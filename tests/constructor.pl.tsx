import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { ingredientData } from '../src/utils/test-data.ts';

import type { Page } from '@playwright/test';
import type { Locator } from 'playwright';

const ingredientsHar = fileURLToPath(new URL('./hars/ingredients.har', import.meta.url));

const userResponse = {
  success: true,
  user: { name: 'Тестовый пользователь', email: 'burger-test@example.test' },
};
const orderNumber = 12345;
const orderResponse = {
  success: true,
  name: 'Тестовый бургер',
  order: {
    _id: 'test-order',
    name: 'Тестовый бургер',
    status: 'done',
    number: orderNumber,
    ingredients: ingredientData,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
};

type ingredientParams = {
  title: string;
  addButton: Locator;
  link: Locator;
};
const getIngredient = async (
  page: Page,
  typeText = 'Булки'
): Promise<ingredientParams> => {
  const ingredient = page
    .locator(`h3:text-is("${typeText}") + ul`)
    .getByRole('listitem')
    .first();
  const title = await ingredient.locator('p').last().innerText();
  const addButton = ingredient.getByRole('button', { name: 'Добавить', exact: true });
  const link = ingredient.locator('a');
  return { title, addButton, link };
};

test.describe('Тестирование страницы конструктора бургера', () => {
  test.beforeAll(async ({ browser }, { project }) => {
    if (existsSync(ingredientsHar)) return;

    const page = await browser.newPage({ baseURL: project.use.baseURL });
    try {
      await page.routeFromHAR(ingredientsHar, {
        url: '**/api/ingredients',
        update: true,
        updateContent: 'embed',
      });
      await page.goto('/');
      await page.getByText('Соберите бургер').waitFor();
    } finally {
      await page.close();
    }
  });

  test.beforeEach(async ({ page }) => {
    await page.routeFromHAR(ingredientsHar, {
      url: '**/api/ingredients',
      update: false,
    });
  });

  test('Проверка добавления ингредиентов из списка в конструктор', async ({ page }) => {
    await page.goto('/');

    const constructor = page.locator('main section').filter({
      has: page.getByRole('button', { name: 'Оформить заказ', exact: true }),
    });

    const bun = await getIngredient(page);
    await bun.addButton.click();
    await expect(
      constructor.getByText(`${bun.title} (верх)`, { exact: true })
    ).toBeVisible();
    await expect(
      constructor.getByText(`${bun.title} (низ)`, { exact: true })
    ).toBeVisible();

    const filling = await getIngredient(page, 'Начинки');
    await filling.addButton.click();
    await expect(constructor.getByText(filling.title, { exact: true })).toBeVisible();
  });

  test('Проверка открытия модельного окна и закрытия крестиком', async ({ page }) => {
    await page.goto('/');
    const ingredient = await getIngredient(page);
    await ingredient.link.click();

    const modals = page.locator('#modals');
    await expect(
      modals.getByRole('heading', { name: 'Детали ингредиента', exact: true })
    ).toBeVisible();
    await expect(
      modals.getByRole('heading', { name: ingredient.title, exact: true })
    ).toBeVisible();

    await modals.getByRole('button', { name: 'Закрыть', exact: true }).click();
    await expect(modals.locator(':scope > *')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test('Проверка открытия модального окна и закрытия кликом по оверлею', async ({
    page,
  }) => {
    await page.goto('/');
    const ingredient = await getIngredient(page);
    await ingredient.link.click();

    const modals = page.locator('#modals');
    await expect(
      modals.getByRole('heading', { name: 'Детали ингредиента', exact: true })
    ).toBeVisible();

    await modals
      .locator('[class^="modal-overlay__overlay_"]')
      .click({ position: { x: 10, y: 10 } });
    await expect(modals.locator(':scope > *')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test('Проверка создания заказа', async ({ context, page }) => {
    await context.addCookies([
      {
        name: 'accessToken',
        value: 'super-secret-auth-token',
        domain: 'localhost',
        path: '/',
      },
    ]);
    await page.addInitScript(() => {
      localStorage.setItem('refreshToken', 'super-secret-refresh-token');
    });

    await page.route('**/api/auth/user', (route) =>
      route.fulfill({ json: userResponse })
    );
    await page.route('**/api/orders', (route) => route.fulfill({ json: orderResponse }));

    await page.goto('/');
    const bun = await getIngredient(page);
    await bun.addButton.click();
    const filling = await getIngredient(page, 'Начинки');
    await filling.addButton.click();

    const orderButton = page.getByRole('button', {
      name: 'Оформить заказ',
      exact: true,
    });
    const constructor = page.locator('main section').filter({ has: orderButton });
    await orderButton.click();

    const modals = page.locator('#modals');
    await expect(
      modals.getByRole('heading', { name: String(orderNumber), exact: true })
    ).toBeVisible();

    await expect(constructor.getByText('Выберите булки', { exact: true })).toHaveCount(
      2
    );
    await expect(
      constructor.getByText('Выберите начинку', { exact: true })
    ).toBeVisible();

    await modals.getByRole('button', { name: 'Закрыть', exact: true }).click();
    await expect(modals.locator(':scope > *')).toHaveCount(0);
  });
});

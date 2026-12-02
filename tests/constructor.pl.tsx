import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import type { Page } from '@playwright/test';
import type { Locator } from 'playwright';

const ingredientsHar = fileURLToPath(new URL('./hars/ingredients.har', import.meta.url));
const userHar = fileURLToPath(new URL('./hars/user.har', import.meta.url));
const orderHar = fileURLToPath(new URL('./hars/order.har', import.meta.url));

type ingredientParams = {
  title: string;
  addButton: Locator;
  link: Locator;
};
const getIngredient = async (
  page: Page,
  typeText = 'Булки',
  index = 0
): Promise<ingredientParams> => {
  const ingredient = page
    .locator(`h3:text-is("${typeText}") + ul`)
    .getByRole('listitem')
    .nth(index);
  const title = await ingredient.locator('p').last().innerText();
  const addButton = ingredient.getByRole('button', { name: 'Добавить', exact: true });
  const link = ingredient.locator('a');
  return { title, addButton, link };
};

test.describe('Тестирование страницы конструктора бургера', () => {
  test.beforeAll(() => {
    for (const harPath of [ingredientsHar, userHar, orderHar]) {
      if (!existsSync(harPath)) {
        throw new Error(`Не найдена HAR-фикстура: ${harPath}`);
      }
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

  test('Проверка открытия модального окна и его закрытия', async ({ page }) => {
    await page.goto('/');
    let ingredient = await getIngredient(page);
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

    ingredient = await getIngredient(page, 'Булки', 1);
    await ingredient.link.click();
    await expect(
      modals.getByRole('heading', { name: ingredient.title, exact: true })
    ).toBeVisible();

    await modals
      .locator('[class^="modal-overlay__overlay_"]')
      .click({ position: { x: 10, y: 10 } });
    await expect(modals.locator(':scope > *')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test('Проверка создания заказа', async ({ page }) => {
    await page.routeFromHAR(userHar, {
      url: '**/api/auth/user',
      update: false,
    });
    await page.routeFromHAR(orderHar, {
      url: '**/api/orders',
      update: false,
    });
    await page.context().addCookies([
      {
        name: 'accessToken',
        value: 'test-access-token',
        domain: 'localhost',
        path: '/',
      },
    ]);
    await page.addInitScript(() => {
      localStorage.setItem('refreshToken', 'test-refresh-token');
    });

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
    const orderResponse = page.waitForResponse('**/api/orders');
    await orderButton.click();
    const response = await orderResponse;
    const { order } = (await response.json()) as { order: { number: number } };
    const orderNumber = order.number;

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

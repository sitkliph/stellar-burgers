import { expect, test, describe } from '@jest/globals';
import {
  addIngredient,
  moveIngredient,
  removeIngredient,
  cleanConstructor,
  constructorSlice,
} from '@slices';

import { bunData, ingredientData } from '@utils/test-data';

const bun = { ...bunData, id: 'constructor-bun' };
const firstIngredient = { ...ingredientData, id: 'constructor-ingredient-1' };
const secondIngredient = { ...ingredientData, id: 'constructor-ingredient-2' };

const constructorInitialState = {
  bun: null,
  ingredients: [],
};
const filledState = {
  bun,
  ingredients: [firstIngredient, secondIngredient],
};

describe('Тест редьюсера слайса constructor', () => {
  test('Проверка обработки несуществующего экшена', () => {
    const state = constructorSlice.reducer(undefined, { type: 'UNKNOWN' });
    expect(state).toEqual(constructorInitialState);
  });

  test('Проверка добавления ингредиентов', () => {
    const actionAddBun = addIngredient(bunData);
    let state = constructorSlice.reducer(undefined, actionAddBun);
    const actionAddIngredient = addIngredient(ingredientData);
    state = constructorSlice.reducer(state, actionAddIngredient);

    expect(state).toEqual({
      bun: actionAddBun.payload,
      ingredients: [actionAddIngredient.payload],
    });
  });

  test.each([
    { id: firstIngredient.id, offset: 1 },
    { id: secondIngredient.id, offset: -1 },
  ] as const)(
    'Проверка перемещения ингредиента со смещением $offset',
    ({ id, offset }) => {
      const state = constructorSlice.reducer(
        filledState,
        moveIngredient({ id, offset })
      );

      expect(state).toEqual({
        bun,
        ingredients: [secondIngredient, firstIngredient],
      });
    }
  );

  test('Проверка удаления ингредиента', () => {
    const state = constructorSlice.reducer(
      filledState,
      removeIngredient(secondIngredient.id)
    );

    expect(state).toEqual({
      bun,
      ingredients: [firstIngredient],
    });
  });

  test('Проверка очистки конструктора', () => {
    const state = constructorSlice.reducer(filledState, cleanConstructor());
    expect(state).toEqual(constructorInitialState);
  });
});

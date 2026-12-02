import { expect, test, describe } from '@jest/globals';
import { getIngredients, ingredientSlice } from '@slices';

import { ingredientsData } from '@utils/test-data';

import type { TIngredientState } from '@slices/types';

const initialState: TIngredientState = {
  ingredients: [],
  loading: false,
  error: null,
};
const requestId = 'ingredients-request';

describe('Тест редьюсера слайса ingredients', () => {
  test('Проверка обработки несуществующего экшена', () => {
    const state = ingredientSlice.reducer(undefined, { type: 'UNKNOWN' });
    expect(state).toEqual({
      ingredients: [],
      loading: false,
      error: null,
    });
  });

  test('Проверка успешной загрузки ингредиентов', () => {
    const previousState = { ...initialState, loading: true };
    const action = getIngredients.fulfilled(ingredientsData, requestId, undefined);

    const state = ingredientSlice.reducer(previousState, action);

    expect(state).toEqual({
      ingredients: ingredientsData,
      loading: false,
      error: null,
    });
  });

  test('Проверка ошибки сервера', () => {
    const previousState = { ...initialState, loading: true };
    const message = 'Тестовая ошибка загрузки ингредиентов';
    const action = getIngredients.rejected(new Error(message), requestId, undefined);

    const state = ingredientSlice.reducer(previousState, action);

    expect(state).toMatchObject({
      ingredients: [],
      loading: false,
      error: { message },
    });
  });

  test('Проверка ожидания ответа сервера', () => {
    const previousState = {
      ...initialState,
      error: { message: 'Ошибка предыдущего запроса' },
    };
    const action = getIngredients.pending(requestId, undefined);

    const state = ingredientSlice.reducer(previousState, action);

    expect(state).toEqual({ ingredients: [], loading: true, error: null });
  });
});

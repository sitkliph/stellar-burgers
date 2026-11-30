import * as api from '@api';
import { expect, test, describe, afterEach, beforeEach } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import { getIngredients, ingredientSlice } from '@slices';

import { rootReducer } from '@services/rootReducer.ts';
import { ingredientsData } from '@utils/test-data';

import type appStore from '@services/store';
import type { TIngredient } from '@utils-types';

const getIngredientsSpy = jest.spyOn(api, 'getIngredientsApi');

describe('Тест редьюсера слайса ingredients', () => {
  let store: typeof appStore;
  beforeEach(() => {
    store = configureStore({ reducer: rootReducer });
  });
  afterEach(() => {
    getIngredientsSpy.mockReset();
  });

  test('Проверка обработки несуществующего экшена', () => {
    const state = ingredientSlice.reducer(undefined, { type: 'UNKNOWN' });
    expect(state).toEqual({
      ingredients: [],
      loading: false,
      error: null,
    });
  });
  test('Проверка успешной загрузки ингредиентов', async () => {
    const expectedResult: TIngredient[] = ingredientsData;
    getIngredientsSpy.mockResolvedValue(expectedResult);

    await store.dispatch(getIngredients());

    const { ingredients, loading, error } = store.getState().ingredient;
    expect(ingredients).toEqual(expectedResult);
    expect(loading).toBe(false);
    expect(error).toBe(null);
    expect(getIngredientsSpy).toHaveBeenCalledTimes(1);
  });
  test('Проверка ошибки сервера', async () => {
    const response = {
      success: false,
      message: 'Не удалось выполнить запрос к серверу',
    };
    getIngredientsSpy.mockRejectedValue(api.toApiError(response));

    await store.dispatch(getIngredients());

    const { ingredients, loading, error } = store.getState().ingredient;
    expect(ingredients).toEqual([]);
    expect(loading).toBe(false);
    expect(error?.message).toBe(response.message);
    expect(getIngredientsSpy).toHaveBeenCalledTimes(1);
  });
  test('Проверка ожидания ответа сервера', async () => {
    getIngredientsSpy.mockResolvedValue([]);
    const request = store.dispatch(getIngredients());
    const { ingredients, loading, error } = store.getState().ingredient;
    expect(ingredients).toEqual([]);
    expect(loading).toBe(true);
    expect(error).toBe(null);
    await request;
  });
});

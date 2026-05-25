import { defineEventHandler, readBody } from 'h3';
import { searchVectors } from '../services/vector-store';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { query, topK = 3, category } = body;

    if (!query) {
      return {
        success: false,
        error: '查询不能为空',
      };
    }

    const results = await searchVectors(query, topK, category);

    return {
      success: true,
      data: results,
    };
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});

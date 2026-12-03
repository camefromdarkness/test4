require('./test.init');
const request = require('supertest');
const app = require('../src/app');
const { Category, Product } = require('../src/models');

describe('Категории', () => {
  test('POST /api/categories создаёт категорию и возвращает id и slug', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Книги', slug: 'books' })
      .expect(201);

    expect(res.body.success).toBeTruthy();
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.slug).toBe('books');
  });

  test('POST /api/categories возвращает 409 при повторении slug', async () => {
    await Category.create({ name: 'Книги', slug: 'books' });

    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Учебники', slug: 'books' })
      .expect(409);

    expect(res.body.success).toBeFalsy();
  });

  test('DELETE /api/categories/:id возвращает 404 для несуществующей категории', async () => {
    const res = await request(app).delete('/api/categories/99999').expect(404);

    expect(res.body.success).toBeFalsy();
  });

  test('DELETE /api/categories/:id возвращает 409, если в категории есть товары', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    await Product.create({
      name: 'Книга',
      sku: 'BOOK-001',
      price: 500,
      stock: 10,
      categoryId: category.id,
    });

    const res = await request(app).delete(`/api/categories/${category.id}`).expect(409);

    expect(res.body.success).toBeFalsy();
    expect(res.body.error).toMatch(/products/i);
    expect(await Category.findByPk(category.id)).not.toBeNull();
  });
});

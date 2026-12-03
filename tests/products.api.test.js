require('./test.init');
const request = require('supertest');
const app = require('../src/app');
const { Category, Product } = require('../src/models');

describe('Товары', () => {
  test('GET /api/products?active=false возвращает только неактивные товары', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    await Product.create({
      name: 'Активная книга',
      sku: 'BOOK-001',
      price: 500,
      stock: 10,
      categoryId: category.id,
      active: true,
    });
    await Product.create({
      name: 'Скрытая книга',
      sku: 'BOOK-002',
      price: 600,
      stock: 5,
      categoryId: category.id,
      active: false,
    });

    const res = await request(app).get('/api/products?active=false').expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].sku).toBe('BOOK-002');
    expect(res.body.data[0].active).toBe(false);
  });

  test('GET /api/products?category=slug возвращает товары выбранной категории', async () => {
    const books = await Category.create({ name: 'Книги', slug: 'books' });
    const games = await Category.create({ name: 'Игры', slug: 'games' });
    await Product.create({
      name: 'Книга 1', sku: 'BOOK-001', price: 500, stock: 10, categoryId: books.id,
    });
    await Product.create({
      name: 'Книга 2', sku: 'BOOK-002', price: 600, stock: 5, categoryId: books.id,
    });
    await Product.create({
      name: 'Игра', sku: 'GAME-001', price: 700, stock: 3, categoryId: games.id,
    });

    const res = await request(app).get('/api/products?category=books').expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].category.slug).toBe('books');
    expect(res.body.data[1].category.slug).toBe('books');
  });

  test('GET /api/products/:id возвращает товар с категорией', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-001',
      price: 500,
      stock: 10,
      categoryId: category.id,
    });

    const res = await request(app).get(`/api/products/${product.id}`).expect(200);

    expect(res.body.data.category.name).toBe('Книги');
  });

  test('GET /api/products/:id возвращает 404 для несуществующего товара', async () => {
    const res = await request(app).get('/api/products/99999').expect(404);

    expect(res.body.success).toBeFalsy();
  });

  test('POST /api/products возвращает 409 при повторении SKU', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    await Product.create({
      name: 'Книга',
      sku: 'BOOK-001',
      price: 500,
      stock: 10,
      categoryId: category.id,
    });

    const res = await request(app)
      .post('/api/products')
      .send({
        name: 'Другая книга',
        sku: 'BOOK-001',
        price: 600,
        stock: 5,
        categoryId: category.id,
      })
      .expect(409);

    expect(res.body.success).toBeFalsy();
  });
});

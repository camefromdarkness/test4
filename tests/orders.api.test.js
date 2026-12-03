require('./test.init');
const request = require('supertest');
const app = require('../src/app');
const { User, Category, Product, Order, OrderItem } = require('../src/models');

describe('Заказы', () => {
  test('POST /api/orders создаёт заказ, считает сумму и уменьшает остаток товара', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 10, categoryId: category.id,
    });

    const res = await request(app)
      .post('/api/orders')
      .send({ userId: user.id, items: [{ productId: product.id, quantity: 3 }] })
      .expect(201);

    expect(res.body.success).toBeTruthy();
    expect(res.body.data.status).toBe('pending');
    expect(Number(res.body.data.totalAmount)).toBe(1500);
    expect(res.body.data.items).toHaveLength(1);
    expect((await Product.findByPk(product.id)).stock).toBe(7);
  });

  test('POST /api/orders с несуществующим пользователем возвращает 400 и не создаёт записи', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 10, categoryId: category.id,
    });

    const res = await request(app)
      .post('/api/orders')
      .send({ userId: 99999, items: [{ productId: product.id, quantity: 1 }] })
      .expect(400);

    expect(res.body.success).toBeFalsy();
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  test('POST /api/orders с несуществующим товаром возвращает 400 и отменяет изменения', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 8, categoryId: category.id,
    });

    const res = await request(app)
      .post('/api/orders')
      .send({
        userId: user.id,
        items: [
          { productId: product.id, quantity: 2 },
          { productId: 99999, quantity: 1 },
        ],
      })
      .expect(400);

    expect(res.body.success).toBeFalsy();
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
    expect((await Product.findByPk(product.id)).stock).toBe(8);
  });

  test('GET /api/orders/:id возвращает заказ с пользователем, позициями и товарами', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 10, categoryId: category.id,
    });
    const order = await Order.create({ userId: user.id, totalAmount: 500 });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 1,
      unitPrice: 500,
    });

    const res = await request(app).get(`/api/orders/${order.id}`).expect(200);

    expect(res.body.data.user.email).toBe('customer@example.com');
    expect(res.body.data.items[0].product.sku).toBe('BOOK-001');
    expect(res.body.data.items[0].product.name).toBe('Книга');
  });

  test('DELETE /api/orders/:id удаляет заказ и позиции, но оставляет товары', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 10, categoryId: category.id,
    });
    const order = await Order.create({ userId: user.id, totalAmount: 500 });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 1,
      unitPrice: 500,
    });

    await request(app).delete(`/api/orders/${order.id}`).expect(204);

    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
    expect(await Product.count()).toBe(1);
  });

  test('POST /api/orders без userId возвращает 400', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 10, categoryId: category.id,
    });

    const res = await request(app)
      .post('/api/orders')
      .send({ items: [{ productId: product.id, quantity: 1 }] })
      .expect(400);

    expect(res.body.success).toBeFalsy();
  });

  test('POST /api/orders при нехватке товара не создаёт заказ и не меняет остаток', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга', sku: 'BOOK-001', price: 500, stock: 5, categoryId: category.id,
    });

    const res = await request(app)
      .post('/api/orders')
      .send({ userId: user.id, items: [{ productId: product.id, quantity: 10 }] })
      .expect(400);

    expect(res.body.success).toBeFalsy();
    expect((await Product.findByPk(product.id)).stock).toBe(5);
    expect(await Order.count()).toBe(0);
  });
});

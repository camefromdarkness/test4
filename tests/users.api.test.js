require('./test.init');
const request = require('supertest');
const app = require('../src/app');
const { User, Category, Product, Order, OrderItem } = require('../src/models');

describe('Пользователи', () => {
  test('POST /api/users по умолчанию назначает роль customer', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Покупатель', email: 'customer@example.com' })
      .expect(201);

    expect(res.body.success).toBeTruthy();
    expect(res.body.data.role).toBe('customer');
  });

  test('POST /api/users сохраняет явно заданную роль admin', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Администратор', email: 'admin@example.com', role: 'admin' })
      .expect(201);

    expect(res.body.data.role).toBe('admin');
  });

  test('GET /api/users/:id возвращает пользователя с заказами и позициями', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-001',
      price: 500,
      stock: 10,
      categoryId: category.id,
    });
    const order = await Order.create({ userId: user.id, status: 'pending', totalAmount: 1000 });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 2,
      unitPrice: 500,
    });

    const res = await request(app).get(`/api/users/${user.id}`).expect(200);

    expect(res.body.success).toBeTruthy();
    expect(res.body.data.orders).toHaveLength(1);
    expect(res.body.data.orders[0].items).toHaveLength(1);
    expect(res.body.data.orders[0].items[0].quantity).toBe(2);
  });

  test('GET /api/users/:id возвращает 404 для несуществующего пользователя', async () => {
    const res = await request(app).get('/api/users/99999').expect(404);

    expect(res.body.success).toBeFalsy();
  });

  test('DELETE /api/users/:id удаляет пользователя', async () => {
    const user = await User.create({ name: 'Покупатель', email: 'customer@example.com' });

    await request(app).delete(`/api/users/${user.id}`).expect(204);

    expect(await User.findByPk(user.id)).toBeNull();
  });
});

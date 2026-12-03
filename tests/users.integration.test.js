require('./test.init');

const { UniqueConstraintError, ValidationError } = require('sequelize');
const { User, Category, Product, Order, OrderItem } = require('../src/models');

describe('Пользователи', () => {
  test('1. создаёт пользователя с валидными данными и ролью customer по умолчанию', async () => {
    const user = await User.create({
      name: 'Иван',
      email: 'ivan@example.com',
    });

    expect(user.id).toBeDefined();
    expect(user.role).toBe('customer');
  });

  test('2. отклоняет создание пользователя с невалидным email', async () => {
    await expect(User.create({
      name: 'Иван',
      email: 'неверный-email',
    })).rejects.toBeInstanceOf(ValidationError);
  });

  test('3. отклоняет создание пользователя с дублирующимся email', async () => {
    await User.create({ name: 'Иван', email: 'ivan@example.com' });

    await expect(User.create({
      name: 'Пётр',
      email: 'ivan@example.com',
    })).rejects.toBeInstanceOf(UniqueConstraintError);
  });

  test('11. удаление пользователя каскадно удаляет его заказы', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@example.com' });
    await Order.create({ userId: user.id });
    await Order.create({ userId: user.id });

    await user.destroy();

    expect(await Order.count({ where: { userId: user.id } })).toBe(0);
  });

  test('12. удаление пользователя каскадно удаляет заказы и их позиции', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });
    const order = await Order.create({ userId: user.id });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 1,
      unitPrice: product.price,
    });

    await user.destroy();

    expect(await Order.count({ where: { userId: user.id } })).toBe(0);
    expect(await OrderItem.count({ where: { orderId: order.id } })).toBe(0);
  });

  test('14. удаление пользователя не затрагивает товары и категории', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });
    const productsBefore = await Product.count();
    const categoriesBefore = await Category.count();

    await user.destroy();

    expect(await Product.count()).toBe(productsBefore);
    expect(await Category.count()).toBe(categoriesBefore);
  });

  test('15. удаление пользователя не затрагивает заказы другого пользователя', async () => {
    const firstUser = await User.create({ name: 'Иван', email: 'ivan@example.com' });
    const secondUser = await User.create({ name: 'Пётр', email: 'petr@example.com' });
    const firstOrder = await Order.create({ userId: firstUser.id });
    const secondOrder = await Order.create({ userId: secondUser.id });

    await firstUser.destroy();

    expect(await Order.count({ where: { userId: secondUser.id } })).toBe(1);
    expect(await Order.findByPk(secondOrder.id)).not.toBeNull();
    expect(await Order.findByPk(firstOrder.id)).toBeNull();
  });
});

require('./test.init');

const { ValidationError, ForeignKeyConstraintError } = require('sequelize');
const { User, Category, Product, Order, OrderItem } = require('../src/models');

describe('Позиции заказа', () => {
  test('9. отклоняет создание позиции заказа с quantity = 0', async () => {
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

    await expect(OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 0,
      unitPrice: product.price,
    })).rejects.toBeInstanceOf(ValidationError);
  });

  test('10. отклоняет создание позиции заказа с несуществующим productId', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@example.com' });
    const order = await Order.create({ userId: user.id });

    await expect(OrderItem.create({
      orderId: order.id,
      productId: 9999,
      quantity: 1,
      unitPrice: 100,
    })).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  });

  test('13. удаление заказа каскадно удаляет только его позиции', async () => {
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
    const otherOrder = await Order.create({ userId: user.id });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 1,
      unitPrice: product.price,
    });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 2,
      unitPrice: product.price,
    });
    await OrderItem.create({
      orderId: order.id,
      productId: product.id,
      quantity: 3,
      unitPrice: product.price,
    });
    await OrderItem.create({
      orderId: otherOrder.id,
      productId: product.id,
      quantity: 1,
      unitPrice: product.price,
    });

    await order.destroy();

    expect(await OrderItem.count({ where: { orderId: order.id } })).toBe(0);
    expect(await OrderItem.count({ where: { orderId: otherOrder.id } })).toBe(1);
  });

  test('20. после удаления заказа можно удалить товар', async () => {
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

    await order.destroy();
    await product.destroy();

    expect(await Product.count()).toBe(0);
  });
});

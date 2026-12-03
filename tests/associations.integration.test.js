require('./test.init');


const { User, Category, Product, Order, OrderItem } = require('../src/models');

describe('Связи и выборки', () => {
  test('21. находит заказ с позициями и связанными товарами', async () => {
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
      quantity: 3,
      unitPrice: product.price,
    });

    const [foundOrder] = await Order.findAll({
      where: { id: order.id },
      include: [{
        model: OrderItem,
        as: 'items',
        include: [{ model: Product, as: 'product' }],
      }],
    });

    expect(foundOrder.items[0].product.name).toBe('Книга');
    expect(foundOrder.items[0].quantity).toBe(3);
  });

  test('22. находит все заказы пользователя с вложенными позициями', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@example.com' });
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });
    const firstOrder = await Order.create({ userId: user.id });
    const secondOrder = await Order.create({ userId: user.id });
    await OrderItem.create({
      orderId: firstOrder.id,
      productId: product.id,
      quantity: 1,
      unitPrice: product.price,
    });
    await OrderItem.create({
      orderId: secondOrder.id,
      productId: product.id,
      quantity: 1,
      unitPrice: product.price,
    });

    const foundUser = await User.findByPk(user.id, {
      include: [{
        model: Order,
        as: 'orders',
        include: [{ model: OrderItem, as: 'items' }],
      }],
    });

    expect(foundUser.orders).toHaveLength(2);
    expect(foundUser.orders[0].items).toHaveLength(1);
    expect(foundUser.orders[1].items).toHaveLength(1);
  });
});

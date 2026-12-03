require('./test.init');

const { ValidationError, ForeignKeyConstraintError } = require('sequelize');
const { User, Category, Product, Order, OrderItem } = require('../src/models');

describe('Товары', () => {
  test('5. отклоняет создание товара с отрицательной ценой', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });

    await expect(Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: -10,
      stock: 5,
      categoryId: category.id,
    })).rejects.toBeInstanceOf(ValidationError);
  });

  test('6. отклоняет создание товара с отрицательным остатком', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });

    await expect(Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: -5,
      categoryId: category.id,
    })).rejects.toBeInstanceOf(ValidationError);
  });

  test('7. создаёт товар и связывает его с категорией', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });

    expect(product.categoryId).toBe(category.id);
  });

  test('8. отклоняет создание товара с несуществующим categoryId', async () => {
    await expect(Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: 9999,
    })).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  });

  test('18. нельзя удалить товар, который присутствует в заказе', async () => {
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

    await expect(product.destroy()).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  });

  test('19. можно удалить товар, который не входит ни в один заказ', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });

    await product.destroy();

    expect(await Product.count()).toBe(0);
  });

  test('23. возвращает только товары выбранной категории по slug', async () => {
    const firstCategory = await Category.create({ name: 'Книги', slug: 'knigi' });
    const secondCategory = await Category.create({ name: 'Игрушки', slug: 'igrushki' });
    const firstProduct = await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: firstCategory.id,
    });
    await Product.create({
      name: 'Мяч',
      sku: 'TOY-1',
      price: 50,
      stock: 10,
      categoryId: secondCategory.id,
    });

    const products = await Product.findAll({
      include: [{
        model: Category,
        as: 'category',
        where: { slug: 'knigi' },
      }],
    });

    expect(products.map((product) => product.id)).toEqual([firstProduct.id]);
  });

  test('24. возвращает только неактивные товары', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    await Product.create({
      name: 'Активная книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
      active: true,
    });
    const inactiveProduct = await Product.create({
      name: 'Неактивная книга',
      sku: 'BOOK-2',
      price: 100,
      stock: 5,
      categoryId: category.id,
      active: false,
    });

    const products = await Product.findAll({ where: { active: false } });

    expect(products.map((product) => product.id)).toEqual([inactiveProduct.id]);
  });
});

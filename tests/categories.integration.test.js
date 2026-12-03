require('./test.init');

const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const { Category, Product } = require('../src/models');

describe('Категории', () => {
  test('4. создаёт категорию и отклоняет дубликаты slug и name независимо', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });

    await expect(Category.create({ name: 'Другая категория', slug: category.slug }))
      .rejects.toBeInstanceOf(UniqueConstraintError);
    await expect(Category.create({ name: category.name, slug: 'drugaya-kategoriya' }))
      .rejects.toBeInstanceOf(UniqueConstraintError);
  });

  test('16. нельзя удалить категорию, в которой есть товары', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });

    await expect(category.destroy()).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  });

  test('17. можно удалить категорию после удаления всех её товаров', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'knigi' });
    const product = await Product.create({
      name: 'Книга',
      sku: 'BOOK-1',
      price: 100,
      stock: 5,
      categoryId: category.id,
    });
    await product.destroy();

    await category.destroy();

    expect(await Category.count()).toBe(0);
  });
});

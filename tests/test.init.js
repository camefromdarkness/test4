const { sequelize, User, Category, Product, Order, OrderItem } = require('../src/models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterEach(async () => {
  await OrderItem.destroy({ where: {}, truncate: true });
  await Order.destroy({ where: {}, truncate: true });
  await Product.destroy({ where: {}, truncate: true });
  await Category.destroy({ where: {}, truncate: true });
  await User.destroy({ where: {}, truncate: true });
});

afterAll(async () => {
  await sequelize.close();
});

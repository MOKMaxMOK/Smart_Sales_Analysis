"""Generate 10,000 deterministic sample orders. Run: python seed.py"""
import random
from datetime import date, timedelta

from faker import Faker
from sqlalchemy import func

from app.db.database import Base, SessionLocal, engine
from app.models import Member, Order, OrderItem, Product

fake = Faker('en_HK')
random.seed(42)
Faker.seed(42)


def main() -> int:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        existing = db.query(func.count(Order.id)).scalar() or 0
        if existing:
            print(f"Database already contains {existing} orders. Seed skipped.")
            return existing
        regions = ['Hong Kong Island', 'Kowloon', 'New Territories']
        categories = ['Home & Living', 'Electronics', 'Sports & Outdoors', 'Groceries', 'Beauty & Wellness']
        members = [Member(member_code=f'M{i:04d}', name=fake.name(), email=f'user{i}@example.com', region=random.choice(regions)) for i in range(500)]
        products = [Product(sku=f'SKU-{i:03d}', name=f'{fake.word().title()} {fake.word().title()} {i + 1}', category=random.choice(categories), price=round(random.uniform(99, 4999), 0), current_stock=random.randint(30, 260)) for i in range(50)]
        db.add_all(members + products)
        db.flush()
        today = date.today()
        orders = []
        items = []
        for i in range(10000):
            member = random.choice(members)
            ordered_at = today - timedelta(days=random.randint(0, 729))
            order = Order(order_number=f'SO-{ordered_at:%Y%m%d}-{i:05d}', order_date=ordered_at, member_id=member.id,
                          region=member.region, channel=random.choice(['Website', 'Marketplace', 'Social']), status='completed', total_amount=0)
            orders.append(order)
            for _ in range(random.choices([1, 2, 3], [0.72, 0.23, 0.05])[0]):
                product = random.choice(products)
                qty = random.randint(1, 3)
                price = float(product.price)
                items.append(OrderItem(order_id=None, product_id=product.id, quantity=qty, unit_price=price, line_total=qty * price))
        db.add_all(orders)
        db.flush()
        order_totals = {o.id: 0.0 for o in orders}
        item_iter = iter(items)
        for order in orders:
            # Every order has at least one item; distribute remaining items while retaining associations.
            count = 1
            try:
                first = next(item_iter)
                first.order_id = order.id
                order_totals[order.id] += float(first.line_total)
                db.add(first)
                for extra in range(random.choices([0, 1, 2], [0.72, 0.23, 0.05])[0]):
                    try:
                        item = next(item_iter)
                    except StopIteration:
                        break
                    item.order_id = order.id
                    order_totals[order.id] += float(item.line_total)
                    db.add(item)
            except StopIteration:
                break
        for order in orders:
            order.total_amount = round(order_totals[order.id], 2)
        db.commit()
        total = db.query(func.count(Order.id)).scalar()
        print(f'Seeded {len(members)} members, {len(products)} products and {total} orders.')
        return total


if __name__ == '__main__':
    main()

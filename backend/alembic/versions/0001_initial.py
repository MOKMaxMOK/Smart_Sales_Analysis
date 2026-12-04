"""Initial SalesAI schema"""
from alembic import op
import sqlalchemy as sa

revision = '0001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('users', sa.Column('id', sa.Integer(), primary_key=True), sa.Column('email', sa.String(255), nullable=False, unique=True), sa.Column('password_hash', sa.String(255), nullable=False), sa.Column('is_guest', sa.Boolean(), nullable=False, server_default=sa.false()), sa.Column('created_at', sa.DateTime(), nullable=False))
    op.create_index('ix_users_email', 'users', ['email'])
    op.create_table('members', sa.Column('id', sa.Integer(), primary_key=True), sa.Column('member_code', sa.String(100), nullable=False, unique=True), sa.Column('name', sa.String(255), nullable=False, server_default=''), sa.Column('email', sa.String(255), nullable=False, server_default=''), sa.Column('region', sa.String(100), nullable=False, server_default='Unknown'), sa.Column('rfm_recency', sa.Integer()), sa.Column('rfm_frequency', sa.Integer()), sa.Column('rfm_monetary', sa.Numeric(14, 2)), sa.Column('rfm_group', sa.String(50)), sa.Column('created_at', sa.DateTime(), nullable=False))
    op.create_index('ix_members_member_code', 'members', ['member_code']); op.create_index('ix_members_email', 'members', ['email']); op.create_index('ix_members_region', 'members', ['region']); op.create_index('ix_members_rfm_group', 'members', ['rfm_group'])
    op.create_table('products', sa.Column('id', sa.Integer(), primary_key=True), sa.Column('sku', sa.String(100), nullable=False, unique=True), sa.Column('name', sa.String(255), nullable=False), sa.Column('category', sa.String(100), nullable=False, server_default='Uncategorized'), sa.Column('price', sa.Numeric(12, 2), nullable=False, server_default='0'), sa.Column('cost', sa.Numeric(12, 2), nullable=False, server_default='0'), sa.Column('current_stock', sa.Integer(), nullable=False, server_default='0'))
    op.create_index('ix_products_sku', 'products', ['sku']); op.create_index('ix_products_category', 'products', ['category'])
    op.create_table('orders', sa.Column('id', sa.Integer(), primary_key=True), sa.Column('order_number', sa.String(100), nullable=False, unique=True), sa.Column('order_date', sa.Date(), nullable=False), sa.Column('member_id', sa.Integer(), sa.ForeignKey('members.id')), sa.Column('region', sa.String(100), nullable=False, server_default='Unknown'), sa.Column('channel', sa.String(50), nullable=False, server_default='Online'), sa.Column('status', sa.String(30), nullable=False, server_default='completed'), sa.Column('total_amount', sa.Numeric(14, 2), nullable=False, server_default='0'), sa.Column('created_at', sa.DateTime(), nullable=False))
    op.create_index('ix_orders_order_number', 'orders', ['order_number']); op.create_index('ix_orders_order_date', 'orders', ['order_date']); op.create_index('ix_orders_member_id', 'orders', ['member_id']); op.create_index('ix_orders_region', 'orders', ['region']); op.create_index('ix_orders_date_member', 'orders', ['order_date', 'member_id'])
    op.create_table('order_items', sa.Column('id', sa.Integer(), primary_key=True), sa.Column('order_id', sa.Integer(), sa.ForeignKey('orders.id', ondelete='CASCADE'), nullable=False), sa.Column('product_id', sa.Integer(), sa.ForeignKey('products.id'), nullable=False), sa.Column('quantity', sa.Integer(), nullable=False, server_default='1'), sa.Column('unit_price', sa.Numeric(12, 2), nullable=False, server_default='0'), sa.Column('line_total', sa.Numeric(14, 2), nullable=False, server_default='0'))
    op.create_index('ix_order_items_order_id', 'order_items', ['order_id']); op.create_index('ix_order_items_product_id', 'order_items', ['product_id']); op.create_index('ix_items_product_order', 'order_items', ['product_id', 'order_id'])


def downgrade() -> None:
    op.drop_table('order_items'); op.drop_table('orders'); op.drop_table('products'); op.drop_table('members'); op.drop_table('users')

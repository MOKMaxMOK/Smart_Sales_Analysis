import pandas as pd
import pytest
from fastapi import HTTPException

from app.services.cleaning import clean_dataframe


def csv_bytes(text: str) -> bytes:
    return text.encode('utf-8-sig')


def test_cleaning_fills_values_and_calculates_totals():
    data = csv_bytes('order_number,order_date,member_code,region,sku,product_name,category,quantity,unit_price\nSO-1,2024-01-01,M1,台北,P1,產品A,家居,2,100\nSO-1,2024-01-01,M1,台北,P1,產品A,家居,2,100\nSO-2,2024-01-02,M2,,P2,產品B,家居,,150\n')
    frame, report = clean_dataframe('test.csv', data)
    assert report['rows_before'] == 3
    assert report['rows_after'] == 2
    assert len(frame) == 2
    assert frame.loc[frame.order_number == 'SO-2', 'quantity'].iloc[0] == 2
    assert frame.loc[frame.order_number == 'SO-2', 'total_amount'].iloc[0] == 300
    assert any(x['type'] == 'duplicates' for x in report['issues'])


def test_unsupported_format_rejected():
    with pytest.raises(HTTPException) as exc:
        clean_dataframe('data.txt', b'hello')
    assert exc.value.status_code == 400


def test_missing_required_column_rejected():
    with pytest.raises(HTTPException) as exc:
        clean_dataframe('test.csv', csv_bytes('foo,bar\n1,2\n'))
    assert exc.value.status_code == 400


def test_optional_current_stock_is_normalised():
    data = csv_bytes('order_number,order_date,member_code,sku,quantity,unit_price,current_stock\nSO-3,2024-02-01,M3,P3,1,99,42\n')
    frame, report = clean_dataframe('stock.csv', data)
    assert int(frame.iloc[0].current_stock) == 42
    assert 'current_stock' in report['columns_fixed']

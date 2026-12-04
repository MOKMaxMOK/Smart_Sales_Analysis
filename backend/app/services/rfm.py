from datetime import date

import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import Member, Order


def calculate_rfm(db: Session) -> dict:
    today = date.today()
    rows = db.query(Member.id, Member.member_code, Member.name, Member.region,
                    func.max(Order.order_date).label("last_order"),
                    func.count(Order.id).label("frequency"),
                    func.coalesce(func.sum(Order.total_amount), 0).label("monetary")) \
        .outerjoin(Order, Order.member_id == Member.id).group_by(Member.id).all()
    if not rows:
        return {"groups": [], "member_samples": [], "total_members": 0}
    features = np.array([[(today - r.last_order).days if r.last_order else 3650, r.frequency, float(r.monetary)] for r in rows])
    scaled = StandardScaler().fit_transform(features)
    k = min(4, len(rows))
    model = KMeans(n_clusters=k, random_state=42, n_init=10).fit(scaled)
    centroids = model.cluster_centers_
    r_col, f_col, m_col = centroids[:, 0], centroids[:, 1], centroids[:, 2]
    r_range = max(float(np.ptp(r_col)), 0.001)
    f_range = max(float(np.ptp(f_col)), 0.001)
    m_range = max(float(np.ptp(m_col)), 0.001)
    scores = (1 - (r_col - r_col.min()) / r_range) * 0.35 + (f_col - f_col.min()) / f_range * 0.25 + (m_col - m_col.min()) / m_range * 0.4
    ranked = sorted(range(k), key=lambda c: scores[c])
    labels: dict[int, str] = {}
    if k >= 4:
        labels[ranked[-1]] = "Champion"
        labels[ranked[-2]] = "Loyal"
        labels[ranked[-3]] = "Potential"
        labels[ranked[-4]] = "At-Risk"
    else:
        defaults = ["At-Risk", "Potential", "Loyal", "Champion"]
        for rank, cluster in enumerate(ranked):
            labels[cluster] = defaults[max(0, k - 1 - rank) + (4 - k)] if k < 4 else defaults[rank]
    # Guarantee unique human-readable labels for small datasets.
    used: set[str] = set()
    for cluster in range(k):
        if cluster not in labels or labels[cluster] in used:
            labels[cluster] = next((x for x in ["At-Risk", "Potential", "Loyal", "Champion"] if x not in used), f"Segment {cluster + 1}")
        used.add(labels[cluster])
    groups: dict[str, list[float]] = {}
    samples = []
    updates = []
    for idx, row in enumerate(rows):
        cluster = int(model.labels_[idx])
        label = labels[cluster]
        r, f, m = features[idx]
        groups.setdefault(label, []).extend([r, f, m])
        updates.append({"id": row.id, "rfm_recency": int(r), "rfm_frequency": int(f), "rfm_monetary": round(float(m), 2), "rfm_group": label})
        if len(samples) < 250 and (idx < 20 or idx % max(1, len(rows) // 200) == 0):
            samples.append({"id": row.id, "member_code": row.member_code, "name": row.name, "region": row.region, "recency": int(r), "frequency": int(f), "monetary": round(float(m), 2), "group": label})
    db.bulk_update_mappings(Member, updates)
    db.commit()
    group_response = [{"name": name, "count": len(v) // 3, "avg_rfm": {"recency": round(sum(v[0::3]) / (len(v) // 3), 1), "frequency": round(sum(v[1::3]) / (len(v) // 3), 1), "monetary": round(sum(v[2::3]) / (len(v) // 3), 2)}} for name, v in sorted(groups.items())]
    return {"groups": group_response, "member_samples": samples[:250], "total_members": len(rows)}

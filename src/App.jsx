import { useState, useEffect, useCallback, useRef } from "react";

// ─── API service ──────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function searchDeals(query, retailers = [], minDiscount = null) {
  const params = new URLSearchParams({
    q: query,
    retailers: retailers.join(",") || "amazon,walmart,target,bestbuy,newegg",
    limit: "40",
    ...(minDiscount ? { min_discount: minDiscount } : {}),
  });
  const res = await fetch(`${API_BASE}/search?${params}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// ─── Constants ────────────────────────────────────────────────────────────────
const RETAILERS = [
  { id: "amazon", label: "Amazon", color: "#FF9900" },
  { id: "walmart", label: "Walmart", color: "#0071DC" },
  { id: "target", label: "Target", color: "#CC0000" },
  { id: "bestbuy", label: "Best Buy", color: "#003B64" },
  { id: "newegg", label: "Newegg", color: "#E2231A" },
  { id: "costco", label: "Costco", color: "#E31837" },
  { id: "homedepot", label: "Home Depot", color: "#F96302" },
  { id: "slickdeals", label: "Slickdeals", color: "#7A2B8E" },
];

const CATEGORIES = ["All", "Electronics", "Home", "Clothing", "Gaming", "Kitchen", "Outdoor", "Tools"];

const TRENDING = [
  "4K TV deals", "AirPods sale", "Gaming laptop", "Instant Pot",
  "Robot vacuum", "Standing desk", "Monitor deals", "iPad sale"
];

// ─── Score badge ──────────────────────────────────────────────────────────────
function ScoreBadge({ score }) {
  if (!score) return null;
  const color = score >= 8 ? "#16a34a" : score >= 5 ? "#d97706" : "#dc2626";
  const bg = score >= 8 ? "#dcfce7" : score >= 5 ? "#fef3c7" : "#fee2e2";
  return (
    <span style={{
      background: bg, color, fontSize: 11, fontWeight: 700,
      padding: "2px 8px", borderRadius: 20, letterSpacing: 0.3
    }}>
      ★ {score.toFixed(1)}
    </span>
  );
}

// ─── Deal card ────────────────────────────────────────────────────────────────
function DealCard({ deal, index }) {
  const [saved, setSaved] = useState(false);
  const savings = deal.original_price
    ? (deal.original_price - deal.sale_price).toFixed(2)
    : null;

  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e5e7eb",
      borderRadius: 14,
      overflow: "hidden",
      transition: "all 0.2s ease",
      cursor: "pointer",
      animation: `fadeSlideIn 0.3s ease ${index * 0.04}s both`,
    }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = "translateY(-3px)";
        e.currentTarget.style.boxShadow = "0 12px 40px rgba(0,0,0,0.12)";
        e.currentTarget.style.borderColor = "#6366f1";
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "none";
        e.currentTarget.style.borderColor = "#e5e7eb";
      }}
    >
      {/* Image area */}
      <div style={{
        height: 160, background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative", overflow: "hidden"
      }}>
        {deal.image_url ? (
          <img src={deal.image_url} alt={deal.product_name}
            style={{ maxHeight: 140, maxWidth: "90%", objectFit: "contain" }}
            onError={e => { e.target.style.display = "none"; }}
          />
        ) : (
          <div style={{ fontSize: 48, opacity: 0.15 }}>🛍️</div>
        )}

        {/* Discount badge */}
        {deal.discount_pct && (
          <div style={{
            position: "absolute", top: 10, left: 10,
            background: "#ef4444", color: "#fff",
            fontSize: 12, fontWeight: 800, padding: "3px 10px",
            borderRadius: 20, letterSpacing: 0.5
          }}>
            -{Math.round(deal.discount_pct)}%
          </div>
        )}

        {/* Coupon indicator */}
        {deal.coupon_code && (
          <div style={{
            position: "absolute", top: 10, right: 10,
            background: "#7c3aed", color: "#fff",
            fontSize: 10, fontWeight: 700, padding: "3px 8px",
            borderRadius: 20
          }}>
            COUPON
          </div>
        )}

        {/* Watchlist button */}
        <button onClick={e => { e.stopPropagation(); setSaved(!saved); }}
          style={{
            position: "absolute", bottom: 8, right: 8,
            background: saved ? "#ef4444" : "rgba(255,255,255,0.9)",
            border: "none", borderRadius: "50%",
            width: 32, height: 32, cursor: "pointer",
            fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.15s", boxShadow: "0 2px 8px rgba(0,0,0,0.15)"
          }}>
          {saved ? "♥" : "♡"}
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: "14px 16px" }}>
        {/* Retailer + score */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{
            fontSize: 11, fontWeight: 600, textTransform: "uppercase",
            letterSpacing: 0.8, color: "#6366f1"
          }}>
            {deal.retailer}
          </span>
          <ScoreBadge score={deal.deal_score} />
        </div>

        {/* Product name */}
        <p style={{
          fontSize: 13, fontWeight: 500, color: "#111827",
          margin: "0 0 10px", lineHeight: 1.4,
          display: "-webkit-box", WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical", overflow: "hidden"
        }}>
          {deal.product_name}
        </p>

        {/* Pricing */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 22, fontWeight: 800, color: "#111827" }}>
            ${deal.sale_price.toFixed(2)}
          </span>
          {deal.original_price && (
            <span style={{ fontSize: 13, color: "#9ca3af", textDecoration: "line-through" }}>
              ${deal.original_price.toFixed(2)}
            </span>
          )}
          {savings && (
            <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>
              save ${savings}
            </span>
          )}
        </div>

        {/* Coupon code */}
        {deal.coupon_code && (
          <div style={{
            background: "#f5f3ff", border: "1px dashed #7c3aed",
            borderRadius: 8, padding: "6px 10px", marginBottom: 8,
            display: "flex", alignItems: "center", gap: 8
          }}>
            <span style={{ fontSize: 11, color: "#7c3aed", fontWeight: 600 }}>CODE:</span>
            <code style={{ fontSize: 12, fontWeight: 700, color: "#5b21b6", letterSpacing: 1 }}>
              {deal.coupon_code}
            </code>
          </div>
        )}

        {/* Rating */}
        {deal.rating && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 1 }}>
              {[1, 2, 3, 4, 5].map(s => (
                <span key={s} style={{
                  fontSize: 11,
                  color: s <= Math.round(deal.rating) ? "#f59e0b" : "#d1d5db"
                }}>★</span>
              ))}
            </div>
            <span style={{ fontSize: 11, color: "#6b7280" }}>
              {deal.rating.toFixed(1)} {deal.review_count ? `(${deal.review_count.toLocaleString()})` : ""}
            </span>
          </div>
        )}

        {/* CTA */}
        <a href={deal.product_url || "#"} target="_blank" rel="noopener noreferrer"
          style={{
            display: "block", textAlign: "center",
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            color: "#fff", textDecoration: "none",
            fontSize: 13, fontWeight: 600, padding: "9px",
            borderRadius: 8, transition: "opacity 0.15s"
          }}
          onMouseEnter={e => e.target.style.opacity = "0.9"}
          onMouseLeave={e => e.target.style.opacity = "1"}
        >
          View Deal →
        </a>
      </div>
    </div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function DealSkeleton() {
  return (
    <div style={{
      background: "#fff", border: "1px solid #e5e7eb",
      borderRadius: 14, overflow: "hidden"
    }}>
      <div style={{ height: 160, background: "#f3f4f6", animation: "pulse 1.5s ease-in-out infinite" }} />
      <div style={{ padding: "14px 16px" }}>
        {[100, 80, 60].map((w, i) => (
          <div key={i} style={{
            height: i === 0 ? 14 : i === 1 ? 20 : 10,
            width: `${w}%`, background: "#f3f4f6",
            borderRadius: 4, marginBottom: 10,
            animation: "pulse 1.5s ease-in-out infinite"
          }} />
        ))}
      </div>
    </div>
  );
}

// ─── Stats bar ────────────────────────────────────────────────────────────────
function StatsBar({ response }) {
  if (!response) return null;
  const avgScore = response.deals.reduce((s, d) => s + (d.deal_score || 0), 0) / (response.deals.length || 1);
  const withCoupons = response.deals.filter(d => d.coupon_code).length;
  const avgDiscount = response.deals.reduce((s, d) => s + (d.discount_pct || 0), 0) / (response.deals.length || 1);

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
      gap: 12, marginBottom: 24
    }}>
      {[
        { label: "Deals Found", value: response.total, icon: "🎯" },
        { label: "Avg Deal Score", value: avgScore.toFixed(1) + "/10", icon: "⭐" },
        { label: "With Coupons", value: withCoupons, icon: "🏷️" },
        { label: "Avg Discount", value: Math.round(avgDiscount) + "%", icon: "💰" },
      ].map((s, i) => (
        <div key={i} style={{
          background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12,
          padding: "14px 16px", textAlign: "center"
        }}>
          <div style={{ fontSize: 22 }}>{s.icon}</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#111827", lineHeight: 1.2 }}>{s.value}</div>
          <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [query, setQuery] = useState("");
  const [selectedRetailers, setSelectedRetailers] = useState(
    RETAILERS.slice(0, 5).map(r => r.id)
  );
  const [activeCategory, setActiveCategory] = useState("All");
  const [minDiscount, setMinDiscount] = useState(0);
  const [sortBy, setSortBy] = useState("score");
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef(null);

  const handleSearch = useCallback(async (q = query) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const data = await searchDeals(
        activeCategory !== "All" ? `${q} ${activeCategory}` : q,
        selectedRetailers,
        minDiscount > 0 ? minDiscount : null
      );
      setResponse(data);
      setDeals(data.deals || []);
    } catch (err) {
      setError("Crawl failed — is the backend running? Check console.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [query, selectedRetailers, minDiscount, activeCategory]);

  // Sort deals
  const sortedDeals = [...deals].sort((a, b) => {
    if (sortBy === "score") return (b.deal_score || 0) - (a.deal_score || 0);
    if (sortBy === "price_asc") return a.sale_price - b.sale_price;
    if (sortBy === "price_desc") return b.sale_price - a.sale_price;
    if (sortBy === "discount") return (b.discount_pct || 0) - (a.discount_pct || 0);
    return 0;
  });

  const toggleRetailer = (id) => {
    setSelectedRetailers(prev =>
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
    );
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #f8faff 0%, #f0f4ff 50%, #faf5ff 100%)",
      fontFamily: "'Inter', -apple-system, sans-serif"
    }}>
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        * { box-sizing: border-box; }
        input:focus { outline: none; }
      `}</style>

      {/* Header */}
      <div style={{
        background: "rgba(255,255,255,0.9)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(99,102,241,0.15)",
        position: "sticky", top: 0, zIndex: 100,
        padding: "0 24px"
      }}>
        <div style={{ maxWidth: 1300, margin: "0 auto", display: "flex", alignItems: "center", gap: 24, height: 64 }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18
            }}>🎯</div>
            <span style={{ fontSize: 18, fontWeight: 800, color: "#111827" }}>
              Deal<span style={{ color: "#6366f1" }}>Hunt</span>
            </span>
            <span style={{
              fontSize: 9, fontWeight: 700, background: "#ede9fe", color: "#7c3aed",
              padding: "2px 6px", borderRadius: 20, letterSpacing: 1
            }}>CRAWL4AI</span>
          </div>

          {/* Search bar */}
          <div style={{ flex: 1, display: "flex", gap: 10 }}>
            <div style={{
              flex: 1, display: "flex", alignItems: "center",
              background: "#fff", border: "1.5px solid #e5e7eb",
              borderRadius: 12, padding: "0 16px", gap: 10,
              transition: "border-color 0.15s"
            }}
              onFocus={() => {}}
            >
              <span style={{ color: "#9ca3af", fontSize: 16 }}>🔍</span>
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                placeholder="Search any product across 50+ retailers..."
                style={{
                  flex: 1, border: "none", background: "transparent",
                  fontSize: 14, color: "#111827", padding: "10px 0"
                }}
              />
              {query && (
                <button onClick={() => setQuery("")}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", fontSize: 16 }}>
                  ×
                </button>
              )}
            </div>
            <button onClick={() => handleSearch()}
              disabled={loading || !query.trim()}
              style={{
                background: loading ? "#818cf8" : "linear-gradient(135deg, #6366f1, #8b5cf6)",
                color: "#fff", border: "none", borderRadius: 12,
                padding: "0 24px", fontSize: 14, fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", gap: 8,
                whiteSpace: "nowrap"
              }}>
              {loading ? (
                <>
                  <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTop: "2px solid #fff", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} />
                  Crawling...
                </>
              ) : "Search"}
            </button>
          </div>

          {/* Crawl time indicator */}
          {response && (
            <div style={{ fontSize: 11, color: "#6b7280", flexShrink: 0, textAlign: "right" }}>
              <div style={{ fontWeight: 600, color: "#6366f1" }}>{response.crawl_duration_ms}ms</div>
              <div>{response.retailers_crawled?.length} retailers</div>
            </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 1300, margin: "0 auto", padding: "24px 24px" }}>

        {/* Trending + filters row */}
        <div style={{ display: "flex", gap: 24, marginBottom: 24, flexWrap: "wrap" }}>
          {/* Trending searches */}
          {!searched && (
            <div style={{ width: "100%" }}>
              <p style={{ fontSize: 12, color: "#9ca3af", marginBottom: 8, fontWeight: 600 }}>TRENDING</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {TRENDING.map(t => (
                  <button key={t} onClick={() => { setQuery(t); handleSearch(t); }}
                    style={{
                      background: "#fff", border: "1px solid #e5e7eb", borderRadius: 20,
                      padding: "6px 14px", fontSize: 13, color: "#374151", cursor: "pointer",
                      transition: "all 0.15s"
                    }}
                    onMouseEnter={e => { e.target.style.borderColor = "#6366f1"; e.target.style.color = "#6366f1"; }}
                    onMouseLeave={e => { e.target.style.borderColor = "#e5e7eb"; e.target.style.color = "#374151"; }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        <div style={{
          background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14,
          padding: "16px 20px", marginBottom: 24
        }}>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
            {/* Retailers */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 8, letterSpacing: 0.8 }}>RETAILERS</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {RETAILERS.map(r => (
                  <button key={r.id}
                    onClick={() => toggleRetailer(r.id)}
                    style={{
                      padding: "5px 12px", borderRadius: 20, fontSize: 12, fontWeight: 500,
                      cursor: "pointer", border: selectedRetailers.includes(r.id) ? `1.5px solid ${r.color}` : "1px solid #e5e7eb",
                      background: selectedRetailers.includes(r.id) ? `${r.color}15` : "#fff",
                      color: selectedRetailers.includes(r.id) ? r.color : "#6b7280",
                      transition: "all 0.15s"
                    }}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 8, letterSpacing: 0.8 }}>CATEGORY</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {CATEGORIES.map(c => (
                  <button key={c} onClick={() => setActiveCategory(c)}
                    style={{
                      padding: "5px 12px", borderRadius: 20, fontSize: 12, fontWeight: 500,
                      cursor: "pointer",
                      border: activeCategory === c ? "1.5px solid #6366f1" : "1px solid #e5e7eb",
                      background: activeCategory === c ? "#ede9fe" : "#fff",
                      color: activeCategory === c ? "#6366f1" : "#6b7280",
                    }}>
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Min discount + Sort */}
            <div style={{ marginLeft: "auto", display: "flex", gap: 16, alignItems: "flex-end" }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 8, letterSpacing: 0.8 }}>
                  MIN DISCOUNT: {minDiscount}%
                </p>
                <input type="range" min={0} max={70} step={5} value={minDiscount}
                  onChange={e => setMinDiscount(Number(e.target.value))}
                  style={{ width: 120 }} />
              </div>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 8, letterSpacing: 0.8 }}>SORT BY</p>
                <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                  style={{
                    padding: "6px 12px", borderRadius: 8, border: "1px solid #e5e7eb",
                    fontSize: 13, color: "#374151", background: "#fff", cursor: "pointer"
                  }}>
                  <option value="score">Deal Score</option>
                  <option value="discount">Biggest Discount</option>
                  <option value="price_asc">Price: Low → High</option>
                  <option value="price_desc">Price: High → Low</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12,
            padding: "14px 18px", marginBottom: 24, color: "#dc2626", fontSize: 14
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Stats */}
        {response && !loading && <StatsBar response={response} />}

        {/* Results header */}
        {searched && !loading && deals.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: "#111827", margin: 0 }}>
              {sortedDeals.length} deals for "<span style={{ color: "#6366f1" }}>{query}</span>"
            </h2>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>
              Powered by Crawl4AI + Claude
            </span>
          </div>
        )}

        {/* Grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 16
        }}>
          {loading
            ? Array(12).fill(0).map((_, i) => <DealSkeleton key={i} />)
            : sortedDeals.map((deal, i) => <DealCard key={i} deal={deal} index={i} />)
          }
        </div>

        {/* Empty state */}
        {!loading && searched && deals.length === 0 && !error && (
          <div style={{ textAlign: "center", padding: "80px 20px" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🔍</div>
            <h3 style={{ fontSize: 20, fontWeight: 600, color: "#111827" }}>No deals found</h3>
            <p style={{ color: "#6b7280", fontSize: 14 }}>
              Try different keywords or make sure the backend is running at {API_BASE}
            </p>
          </div>
        )}

        {/* Welcome state */}
        {!searched && (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: 80, marginBottom: 20 }}>🎯</div>
            <h2 style={{ fontSize: 28, fontWeight: 800, color: "#111827", marginBottom: 12 }}>
              Deal Intelligence Engine
            </h2>
            <p style={{ fontSize: 16, color: "#6b7280", maxWidth: 500, margin: "0 auto 24px" }}>
              Powered by Crawl4AI — scrapes 50+ retailers in real-time, extracts AI-structured deals, ranks by score
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              {["🤖 AI extraction", "⚡ Async crawl", "🏷️ Coupon mining", "📊 Price history", "🔔 Price alerts"].map(f => (
                <span key={f} style={{
                  background: "#ede9fe", color: "#7c3aed",
                  fontSize: 13, fontWeight: 500, padding: "6px 14px",
                  borderRadius: 20
                }}>{f}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

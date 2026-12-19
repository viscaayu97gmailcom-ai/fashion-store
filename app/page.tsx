
const products = [
  {
    name: "Everyday Oversized Shirt",
    category: "TOPS",
    price: "Rp 189.000",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Soft Knit Cardigan",
    category: "KNITWEAR",
    price: "Rp 249.000",
    image:
      "https://images.unsplash.com/photo-1627225924765-552d4b3d7b4c?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Classic Straight Pants",
    category: "BOTTOMS",
    price: "Rp 279.000",
    image:
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Daily Tote Bag",
    category: "ACCESSORIES",
    price: "Rp 159.000",
    image:
      "https://images.unsplash.com/photo-1590874103328-eac38a4f4a7c?auto=format&fit=crop&w=700&q=85",
  },
];

const categories = [
  {
    name: "Tops",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Bottoms",
    image:
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Outerwear",
    image:
      "https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Accessories",
    image:
      "https://images.unsplash.com/photo-1590874103328-eac38a4f4a7c?auto=format&fit=crop&w=700&q=85",
  },
];

export default function Home() {
  return (
    <main>
      {/* Announcement */}
      <div className="announcement">
        FREE SHIPPING FOR ORDERS OVER Rp 500.000
      </div>

      {/* Navbar */}
      <nav className="navbar">
        <a href="/" className="logo">
          STUDIO<span>.</span>
        </a>

        <div className="nav-links">
          <a href="#shop">Shop</a>
          <a href="#categories">Categories</a>
          <a href="#about">Our Story</a>
        </div>

        <div className="nav-actions">
          <a href="/login">Login</a>
          <a href="/cart">Bag (0)</a>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">THE EVERYDAY COLLECTION</p>
          <h1>
            Less, but
            <br />
            <span>better.</span>
          </h1>
          <p className="hero-description">
            Thoughtful essentials for every day.
            Simple pieces, endless possibilities.
          </p>
          <a href="#shop" className="primary-button">
            Explore Collection ↗
          </a>
        </div>

        <div className="hero-image">
          <div className="hero-image-label">
            <span>01 / NEW SEASON</span>
            <span>Everyday, reimagined.</span>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="categories-section" id="categories">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FIND YOUR STYLE</p>
            <h2>Shop by category</h2>
          </div>
          <a href="#shop" className="text-link">
            View all ↗
          </a>
        </div>

        <div className="category-grid">
          {categories.map((category) => (
            <a href="#shop" className="category-card" key={category.name}>
              <div
                className="category-image"
                style={{ backgroundImage: `url(${category.image})` }}
              />
              <div className="category-info">
                <h3>{category.name}</h3>
                <span>↗</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Products */}
      <section className="products-section" id="shop">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CURATED FOR YOU</p>
            <h2>Our favourites</h2>
          </div>
          <a href="#shop" className="text-link">
            Shop all products ↗
          </a>
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.name}>
              <div
                className="product-image"
                style={{ backgroundImage: `url(${product.image})` }}
              >
                <span className="product-tag">NEW</span>
                <button className="quick-add" aria-label={`Add ${product.name}`}>
                  +
                </button>
              </div>
              <div className="product-info">
                <p>{product.category}</p>
                <h3>{product.name}</h3>
                <span className="product-price">{product.price}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Brand Story */}
      <section className="story-section" id="about">
        <div className="story-image" />
        <div className="story-content">
          <p className="eyebrow">OUR PHILOSOPHY</p>
          <h2>Made to wear.<br />Made to last.</h2>
          <p>
            We believe getting dressed should feel simple.
            Timeless silhouettes, soft textures, and pieces
            that make you feel like yourself.
          </p>
          <a href="#shop" className="primary-button">
            Discover our story ↗
          </a>
        </div>
      </section>

      {/* Newsletter */}
      <section className="newsletter">
        <p className="eyebrow">STAY IN THE LOOP</p>
        <h2>A little note from us.</h2>
        <p>New arrivals, styling inspiration, and things worth sharing.</p>
        <div className="newsletter-form">
          <input type="email" placeholder="Your email address" />
          <button type="button">Subscribe ↗</button>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <a href="/" className="logo">
          STUDIO<span>.</span>
        </a>
        <p>Everyday essentials, thoughtfully chosen.</p>
        <div className="footer-links">
          <a href="#shop">Shop</a>
          <a href="#about">About</a>
          <a href="#">Instagram</a>
          <a href="#">Contact</a>
        </div>
        <small>© 2026 STUDIO. All rights reserved.</small>
      </footer>
    </main>
  );
}

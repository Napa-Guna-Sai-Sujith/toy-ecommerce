import bcrypt from 'bcryptjs';
import { query } from './db.js';

const CATEGORIES = [
  {
    name: 'Building & Blocks',
    slug: 'building-blocks',
    description: 'Creative wooden blocks, magnetic tiles, and interlocking bricks for little builders.',
    badge_color: '#FF6B35',
    image_url: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'STEM & Learning',
    slug: 'stem-learning',
    description: 'Science kits, coding robots, solar toys, and brain-teasing puzzles.',
    badge_color: '#0EA5E9',
    image_url: 'https://images.unsplash.com/photo-1535572290543-960a8046f5af?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Plush & Soft Toys',
    slug: 'plush-soft-toys',
    description: 'Huggable teddy bears, friendly dinosaurs, and bedtime companions.',
    badge_color: '#EC4899',
    image_url: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'RC & Vehicles',
    slug: 'rc-vehicles',
    description: 'Remote-control racers, wooden trains, monster trucks, and play garages.',
    badge_color: '#F59E0B',
    image_url: 'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Arts & Crafts',
    slug: 'arts-crafts',
    description: 'Washable paints, clay studio sets, origami kits, and bead jewelry makers.',
    badge_color: '#8B5CF6',
    image_url: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Board Games & Puzzles',
    slug: 'board-games-puzzles',
    description: 'Family strategy games, floor puzzles, and memory card challenges.',
    badge_color: '#10B981',
    image_url: 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=800&q=80',
  },
];

const PRODUCTS = [
  // Building & Blocks (4)
  {
    categorySlug: 'building-blocks',
    name: 'Rainbow Wooden Castle Blocks (64 Pcs)',
    slug: 'rainbow-wooden-castle-blocks',
    description: 'Smooth beechwood building blocks painted with non-toxic water-based colors. Includes arches, pillars, triangles, and a cotton storage bag.',
    price: 1299,
    compare_at_price: 1599,
    age_group: '3-5 yrs',
    safety_note: 'Non-toxic EN71 certified paint. Rounded edges. Adult supervision for under 3 years.',
    stock: 24,
    images: ['https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: false,
  },
  {
    categorySlug: 'building-blocks',
    name: 'Magnetic Geometric Tiles Mega Set (48 Pcs)',
    slug: 'magnetic-geometric-tiles-mega-set',
    description: 'Translucent colorful magnetic tiles that snap together easily to build 3D towers, rockets, and houses.',
    price: 1899,
    compare_at_price: 2299,
    age_group: '3-5 yrs',
    safety_note: 'Ultrasonically welded ABS plastic; magnets safely sealed inside. Choking hazard under 3 yrs.',
    stock: 15,
    images: ['https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: true,
  },
  {
    categorySlug: 'building-blocks',
    name: 'Junior City Brick Builder Box (250 Pcs)',
    slug: 'junior-city-brick-builder-box',
    description: 'Classic interlocking bricks with wheels, windows, and roof tiles to spark endless city-building stories.',
    price: 999,
    compare_at_price: 1299,
    age_group: '6-8 yrs',
    safety_note: 'Contains small parts. Not suitable for children under 36 months.',
    stock: 30,
    images: ['https://images.unsplash.com/photo-1560961911-ba7ef651a56c?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'building-blocks',
    name: 'Soft Silicone Stacking Cups (10 Pcs)',
    slug: 'soft-silicone-stacking-cups',
    description: 'BPA-free pastel stacking and nesting cups for toddlers. Great for bath time, beach play, and early counting.',
    price: 549,
    compare_at_price: 699,
    age_group: '0-2 yrs',
    safety_note: '100% food-grade silicone, BPA & phthalate free. Dishwasher safe.',
    stock: 4,
    images: ['https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: true,
  },

  // STEM & Learning (4)
  {
    categorySlug: 'stem-learning',
    name: 'Solar Rover 6-in-1 Science Kit',
    slug: 'solar-rover-6-in-1-science-kit',
    description: 'Build 6 different solar-powered space models with zero batteries required! Teaches renewable energy and mechanical gears.',
    price: 1149,
    compare_at_price: 1499,
    age_group: '9-12 yrs',
    safety_note: 'Contains small gears and parts. Recommended for ages 8+.',
    stock: 18,
    images: ['https://images.unsplash.com/photo-1535572290543-960a8046f5af?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: true,
  },
  {
    categorySlug: 'stem-learning',
    name: 'Junior Explorer Microscope Lab',
    slug: 'junior-explorer-microscope-lab',
    description: '100x–1200x LED kids microscope with prepared slides, tweezers, and collection vials for budding scientists.',
    price: 1699,
    compare_at_price: 2100,
    age_group: '9-12 yrs',
    safety_note: 'Requires 2x AA batteries (not included). Plastic safety slides included.',
    stock: 10,
    images: ['https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'stem-learning',
    name: 'Wooden Montessori Abacus & Number Board',
    slug: 'wooden-montessori-abacus-board',
    description: 'Brightly colored 10-row bead abacus paired with chunky wooden number tiles for joyful early math.',
    price: 799,
    compare_at_price: 999,
    age_group: '3-5 yrs',
    safety_note: 'Smooth natural wood with child-safe lacquer.',
    stock: 22,
    images: ['https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: false,
  },
  {
    categorySlug: 'stem-learning',
    name: 'Snap-Circuit Electronic Discovery Kit',
    slug: 'snap-circuit-electronic-discovery-kit',
    description: '35+ safe snap-together circuit projects: build doorbells, flying saucers, and light sensors without soldering.',
    price: 1499,
    compare_at_price: 1799,
    age_group: '6-8 yrs',
    safety_note: 'Low-voltage battery operation only. Never connect to wall outlets.',
    stock: 3,
    images: ['https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: true,
  },

  // Plush & Soft Toys (4)
  {
    categorySlug: 'plush-soft-toys',
    name: 'Barnaby Honey Bear Plush (35 cm)',
    slug: 'barnaby-honey-bear-plush',
    description: 'Ultra-soft caramel teddy bear with embroidered eyes and a stitched bow tie. Ready for hugs and bedtime stories.',
    price: 699,
    compare_at_price: 899,
    age_group: '0-2 yrs',
    safety_note: 'Embroidered eyes (no detachable buttons). Hypoallergenic polyester fill.',
    stock: 28,
    images: ['https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: false,
  },
  {
    categorySlug: 'plush-soft-toys',
    name: 'Snuggle Dino Triceratops Plush',
    slug: 'snuggle-dino-triceratops-plush',
    description: 'Mint-green velveteen dinosaur plush with soft felt horns and floppy tail.',
    price: 749,
    compare_at_price: 949,
    age_group: '3-5 yrs',
    safety_note: 'Machine washable on gentle cycle. Safe for all ages.',
    stock: 19,
    images: ['https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: true,
  },
  {
    categorySlug: 'plush-soft-toys',
    name: 'Cloudy Bunny Baby Rattle & Cuddle',
    slug: 'cloudy-bunny-baby-rattle',
    description: 'Organic cotton bunny comforter with a gentle internal rattle chime for newborns and infants.',
    price: 499,
    compare_at_price: 649,
    age_group: '0-2 yrs',
    safety_note: '100% organic cotton outer, zero loose parts. Newborn safe.',
    stock: 20,
    images: ['https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'plush-soft-toys',
    name: 'Giant Astronaut Panda Pillow Plush',
    slug: 'giant-astronaut-panda-pillow-plush',
    description: '45 cm squishy panda wearing a removable star-printed space helmet.',
    price: 1099,
    compare_at_price: 1399,
    age_group: '6-8 yrs',
    safety_note: 'Surface wash only. Flame-retardant free filling.',
    stock: 12,
    images: ['https://images.unsplash.com/photo-1562040506-a9b32cb51b94?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: true,
  },

  // RC & Vehicles (4)
  {
    categorySlug: 'rc-vehicles',
    name: 'Turbo Drift Stunt RC Car (2.4GHz)',
    slug: 'turbo-drift-stunt-rc-car',
    description: '360-degree spinning remote-control stunt racer with rechargeable battery, LED headlights, and all-terrain tires.',
    price: 1599,
    compare_at_price: 1999,
    age_group: '6-8 yrs',
    safety_note: 'USB charging cable included. Remote needs 2x AA batteries. Use in open areas.',
    stock: 14,
    images: ['https://images.unsplash.com/photo-1594787318286-3d835c1d207f?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: true,
  },
  {
    categorySlug: 'rc-vehicles',
    name: 'Wooden Express Train & Track Set (40 Pcs)',
    slug: 'wooden-express-train-track-set',
    description: 'Figure-8 wooden railway with magnetic train cars, bridge, trees, and station house.',
    price: 1399,
    compare_at_price: 1699,
    age_group: '3-5 yrs',
    safety_note: 'Smooth solid wood tracks. Magnetic couplers securely enclosed.',
    stock: 16,
    images: ['https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'rc-vehicles',
    name: 'Die-Cast Construction Fleet (5 Vehicles)',
    slug: 'die-cast-construction-fleet',
    description: 'Metal dump truck, excavator, bulldozer, crane, and mixer with movable parts.',
    price: 849,
    compare_at_price: 1099,
    age_group: '3-5 yrs',
    safety_note: 'Heavy-duty die-cast alloy with rounded plastic edges. Ages 3+.',
    stock: 25,
    images: ['https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'rc-vehicles',
    name: 'SkyHawk Mini Indoor Drone',
    slug: 'skyhawk-mini-indoor-drone',
    description: 'Beginner-friendly palm-sized quadcopter with full propeller guards, auto-hover, and one-key landing.',
    price: 2199,
    compare_at_price: 2699,
    age_group: '9-12 yrs',
    safety_note: 'Propeller guards included. Fly indoors away from faces and hair. Ages 8+.',
    stock: 2,
    images: ['https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: true,
  },

  // Arts & Crafts (4)
  {
    categorySlug: 'arts-crafts',
    name: 'Deluxe Washable Art Studio Suitcase',
    slug: 'deluxe-washable-art-studio-suitcase',
    description: '85-piece portable art kit with crayons, oil pastels, watercolor cakes, markers, and sketching pencils.',
    price: 949,
    compare_at_price: 1199,
    age_group: '6-8 yrs',
    safety_note: 'ASTM D-4236 non-toxic washable inks and paints.',
    stock: 21,
    images: ['https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: false,
  },
  {
    categorySlug: 'arts-crafts',
    name: 'Air-Dry Clay Pottery & Sculpting Kit',
    slug: 'air-dry-clay-pottery-kit',
    description: '12 vibrant tubs of feather-light air-dry clay with 5 sculpting tools and step-by-step animal guide.',
    price: 599,
    compare_at_price: 799,
    age_group: '6-8 yrs',
    safety_note: 'Wheat-free, non-toxic clay. Wash hands after use.',
    stock: 17,
    images: ['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: true,
  },
  {
    categorySlug: 'arts-crafts',
    name: 'Origami & Paper Plane Folding Studio',
    slug: 'origami-paper-plane-studio',
    description: '120 patterned origami sheets and 40 aerodynamic paper plane templates with folding instructions.',
    price: 449,
    compare_at_price: 599,
    age_group: '6-8 yrs',
    safety_note: 'Recycled soy-ink printed paper. No scissors required.',
    stock: 35,
    images: ['https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'arts-crafts',
    name: 'Wooden Bead Bracelet Maker Kit',
    slug: 'wooden-bead-bracelet-maker',
    description: '300 painted wooden beads, alphabet charms, and stretchy cords in a compartment tray.',
    price: 529,
    compare_at_price: 699,
    age_group: '9-12 yrs',
    safety_note: 'Small beads — choking hazard for children under 3 years.',
    stock: 14,
    images: ['https://images.unsplash.com/photo-1582738411706-bfc8e691d1c2?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },

  // Board Games & Puzzles (4)
  {
    categorySlug: 'board-games-puzzles',
    name: 'Jungle Adventure Family Board Game',
    slug: 'jungle-adventure-family-board-game',
    description: 'Fast-paced 2-4 player strategy and luck board game with wooden animal tokens and illustrated jungle map.',
    price: 899,
    compare_at_price: 1149,
    age_group: '6-8 yrs',
    safety_note: 'FSC-certified thick cardboard. Small dice — ages 5+.',
    stock: 19,
    images: ['https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=800&q=80'],
    is_featured: true,
    is_new_arrival: false,
  },
  {
    categorySlug: 'board-games-puzzles',
    name: 'World Map Giant Floor Puzzle (100 Pcs)',
    slug: 'world-map-giant-floor-puzzle',
    description: 'Extra-large 90x60 cm illustrated world map puzzle featuring continents, oceans, and native wildlife.',
    price: 649,
    compare_at_price: 849,
    age_group: '3-5 yrs',
    safety_note: 'Thick 3mm puzzle board with rounded corners.',
    stock: 23,
    images: ['https://images.unsplash.com/photo-1585504198199-20277593b94f?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: true,
  },
  {
    categorySlug: 'board-games-puzzles',
    name: 'Tumbling Timber Tower (54 Blocks)',
    slug: 'tumbling-timber-tower',
    description: 'Classic steady-hand wooden stacking game for family game nights, parties, and picnics.',
    price: 599,
    compare_at_price: 749,
    age_group: '9-12 yrs',
    safety_note: 'Natural sanded pinewood blocks, splinter-free.',
    stock: 27,
    images: ['https://images.unsplash.com/photo-1611996575749-79a3a250f948?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
  {
    categorySlug: 'board-games-puzzles',
    name: 'Magnetic Travel Chess & Checkers Set',
    slug: 'magnetic-travel-chess-checkers',
    description: 'Foldable pocket-friendly chess and checkers board with strong magnetic pieces for road trips.',
    price: 749,
    compare_at_price: 999,
    age_group: '12+ yrs',
    safety_note: 'Contains small magnetic pieces. Recommended ages 6+.',
    stock: 11,
    images: ['https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=800&q=80'],
    is_featured: false,
    is_new_arrival: false,
  },
];

export async function seedIfEmpty() {
  const { rows: catCount } = await query('SELECT COUNT(*)::int AS count FROM categories');
  if (catCount[0].count === 0) {
    const slugToId = {};
    for (const c of CATEGORIES) {
      const res = await query(
        `INSERT INTO categories (name, slug, description, image_url, badge_color)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, slug`,
        [c.name, c.slug, c.description, c.image_url, c.badge_color]
      );
      slugToId[res.rows[0].slug] = res.rows[0].id;
    }

    for (const p of PRODUCTS) {
      await query(
        `INSERT INTO products (
          category_id, name, slug, description, price, compare_at_price,
          age_group, safety_note, stock, images, is_featured, is_new_arrival
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12)`,
        [
          slugToId[p.categorySlug],
          p.name,
          p.slug,
          p.description,
          p.price,
          p.compare_at_price,
          p.age_group,
          p.safety_note,
          p.stock,
          JSON.stringify(p.images),
          p.is_featured,
          p.is_new_arrival,
        ]
      );
    }
    console.log('Seeded 6 categories and 24 toys.');
  }

  const { rows: userCount } = await query('SELECT COUNT(*)::int AS count FROM users');
  if (userCount[0].count === 0) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const customerHash = await bcrypt.hash('Parent@123', 10);

    await query(
      `INSERT INTO users (name, email, password_hash, role, phone, email_verified)
       VALUES ($1, $2, $3, 'admin', $4, TRUE), ($5, $6, $7, 'customer', $8, TRUE)`,
      [
        'Aarav Admin',
        'admin@wondertoy.in',
        adminHash,
        '9876543210',
        'Priya Sharma',
        'parent@wondertoy.in',
        customerHash,
        '9876501234',
      ]
    );

    const { rows: custRows } = await query(
      `SELECT id FROM users WHERE email = 'parent@wondertoy.in'`
    );
    if (custRows[0]) {
      await query(
        `INSERT INTO addresses (user_id, label, full_name, phone, line1, line2, city, state, pincode, is_default)
         VALUES ($1, 'Home', 'Priya Sharma', '9876501234', '42 Sunshine Apartments, MG Road', 'Near Kids Park', 'Bengaluru', 'Karnataka', '560001', TRUE)`,
        [custRows[0].id]
      );
    }
    console.log('Seeded test admin and customer accounts.');
  }

  // Ensure primary admin email is always verified and has admin role
  await query(`UPDATE users SET email_verified = TRUE WHERE email IN ('admin@wondertoy.in', 'parent@wondertoy.in')`);
  const sujithHash = await bcrypt.hash('Admin@123', 10);
  await query(
    `INSERT INTO users (name, email, password_hash, role, email_verified)
     VALUES ('Sujith Admin', 'napagunasaisujith@gmail.com', $1, 'admin', TRUE)
     ON CONFLICT (email) DO UPDATE SET role = 'admin', email_verified = TRUE`,
    [sujithHash]
  );
}

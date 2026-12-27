-- Sample Seed Data for WonderToy Store (6 categories, 24 toys)
-- Run schema.sql first, then seed.sql in Supabase SQL Editor if setting up manually.
-- Note: The Express server also auto-seeds categories, 24 toys, and test users on first boot.

INSERT INTO categories (name, slug, description, badge_color, image_url) VALUES
('Building & Blocks', 'building-blocks', 'Creative wooden blocks, magnetic tiles, and interlocking bricks for little builders.', '#FF6B35', 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80'),
('STEM & Learning', 'stem-learning', 'Science kits, coding robots, solar toys, and brain-teasing puzzles.', '#0EA5E9', 'https://images.unsplash.com/photo-1535572290543-960a8046f5af?auto=format&fit=crop&w=800&q=80'),
('Plush & Soft Toys', 'plush-soft-toys', 'Huggable teddy bears, friendly dinosaurs, and bedtime companions.', '#EC4899', 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=800&q=80'),
('RC & Vehicles', 'rc-vehicles', 'Remote-control racers, wooden trains, monster trucks, and play garages.', '#F59E0B', 'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?auto=format&fit=crop&w=800&q=80'),
('Arts & Crafts', 'arts-crafts', 'Washable paints, clay studio sets, origami kits, and bead jewelry makers.', '#8B5CF6', 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80'),
('Board Games & Puzzles', 'board-games-puzzles', 'Family strategy games, floor puzzles, and memory card challenges.', '#10B981', 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=800&q=80')
ON CONFLICT (slug) DO NOTHING;

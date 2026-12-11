export interface StockPhotoItem {
  id: string;
  title: string;
  url: string;
  thumbUrl: string;
  author: string;
  authorUrl: string;
  category: string;
  tags: string[];
}

export const CURATED_STOCK_PHOTOS: StockPhotoItem[] = [
  {
    id: 'stock-biz-1',
    title: 'Équipe d’entrepreneurs en réunion stratégique',
    url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=400&q=75',
    author: 'Unsplash Team',
    authorUrl: 'https://unsplash.com',
    category: 'business',
    tags: ['business', 'afrique', 'réunion', 'stratégie'],
  },
  {
    id: 'stock-biz-2',
    title: 'Professionnelle utilisant un ordinateur portable dans un bureau moderne',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=75',
    author: 'Christina @ wocintechchat.com',
    authorUrl: 'https://unsplash.com/@wocintechchat',
    category: 'business',
    tags: ['travail', 'technologie', 'bureau', 'femme'],
  },
  {
    id: 'stock-tech-1',
    title: 'Développement logiciel et analyse de données sur écrans',
    url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=75',
    author: 'Luke Peters',
    authorUrl: 'https://unsplash.com/@lukepeters',
    category: 'tech',
    tags: ['data', 'analytics', 'dashboard', 'croissance'],
  },
  {
    id: 'stock-tech-2',
    title: 'Smartphone et paiement mobile sans contact',
    url: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=400&q=75',
    author: 'Blake Wisz',
    authorUrl: 'https://unsplash.com/@blakewisz',
    category: 'ecommerce',
    tags: ['paiement', 'mobile money', 'commerce', 'finance'],
  },
  {
    id: 'stock-edu-1',
    title: 'Session de formation et coaching interactif',
    url: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=400&q=75',
    author: 'Sam Balye',
    authorUrl: 'https://unsplash.com/@sambalye',
    category: 'education',
    tags: ['formation', 'conférence', 'apprentissage', 'succès'],
  },
  {
    id: 'stock-nature-1',
    title: 'Paysage lumineux et ciel dégagé symbolisant la clarté',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=75',
    author: 'Sean Oulashin',
    authorUrl: 'https://unsplash.com/@oulashin',
    category: 'nature',
    tags: ['nature', 'voyage', 'horizon', 'vision'],
  },
  {
    id: 'stock-growth-1',
    title: 'Croissance et poignée de main professionnelle',
    url: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=400&q=75',
    author: 'Cytonn Photography',
    authorUrl: 'https://unsplash.com/@cytonn_photography',
    category: 'business',
    tags: ['partenariat', 'confiance', 'contrat', 'mlm'],
  },
  {
    id: 'stock-office-1',
    title: 'Espace de travail coworking épuré et vert',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80',
    thumbUrl:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=400&q=75',
    author: 'Nastuh Abootalebi',
    authorUrl: 'https://unsplash.com/@nastuh',
    category: 'office',
    tags: ['bureau', 'design', 'espace', 'moderne'],
  },
];

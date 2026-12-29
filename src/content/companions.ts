/** Spread the Gospel 1.2.0: travelling missionary companions. Historical companions are limited to their own time; fictional companions serve in every era. */
import type { RegionId } from './data';

export type CompanionId = 'hanna' | 'samuel' | 'miriam' | 'luke' | 'priscilla' | 'tomas' | 'mackillop' | 'cabrini' | 'drexel';

export interface CompanionDef {
  id: CompanionId;
  name: string;
  role: string;
  historical: boolean;
  free: boolean;
  /** Inclusive historical years. Omitted for fictional companions. */
  from?: number;
  until?: number;
  bio: string;
  trait: string;
  effect: string;
  /** Regions where this companion's local growth bonus is stronger. */
  home?: RegionId[];
  growth: number;
  discounts: Partial<Record<'plant' | 'boost' | 'shield' | 'peace' | 'debate' | 'open', number>>;
  /** Added faith after a paid regional mission in the party's region. */
  faith?: number;
  /** Opposition eased after a paid regional mission in the party's region. */
  calm?: number;
  /** Secular Drift eased after a paid regional mission in the party's region. */
  drift?: number;
  /** Extra days for Local Mission Boost and Persecution Shield. */
  boostDays?: number;
  shieldDays?: number;
  /** Extra starting faith when the party plants a mission. */
  plantFaith?: number;
}

export const COMPANIONS: CompanionDef[] = [
  {
    id: 'hanna', name: 'Hanna', role: 'Translator', historical: false, free: true,
    bio: 'Hanna learns local languages before speaking, and listens to the hopes and questions of the people she meets. She helps the missionary invite others to faith freely and with respect.',
    trait: 'Patient Listener',
    effect: 'Plant a Mission costs 2 less Grace, and a new community begins with a little more faith. Open Doors costs 3 less here. Faith grows 5% faster here.',
    growth: 0.05, discounts: { plant: 2, open: 3 }, plantFaith: 0.006,
  },
  {
    id: 'samuel', name: 'Samuel', role: 'Physician', historical: false, free: false,
    bio: 'Samuel cares for the sick and the poor, welcoming everyone regardless of their beliefs. His work is a witness to Christian mercy.',
    trait: 'Compassionate Care',
    effect: 'Persecution Shield costs 2 less here and lasts 60 days longer. Faith grows 5% faster here. Each paid mission here eases Opposition by 3.',
    growth: 0.05, discounts: { shield: 2 }, shieldDays: 60, calm: 3,
  },
  {
    id: 'miriam', name: 'Miriam', role: 'Catechist', historical: false, free: false,
    bio: 'Miriam teaches the Creed, Scripture and prayer, and helps prepare those who wish to receive the sacraments from the Church.',
    trait: 'Faithful Teacher',
    effect: 'Faith grows 15% faster here. Local Mission Boost lasts 45 days longer, and each paid mission here eases Secular Drift by 1.',
    growth: 0.15, discounts: {}, boostDays: 45, drift: 1,
  },
  {
    id: 'luke', name: 'St Luke', role: 'Physician and Evangelist', historical: true, free: false, from: 48, until: 84,
    bio: 'Paul calls Luke "the beloved physician" (Colossians 4:14). Church tradition holds that Luke wrote the Gospel of Luke and the Acts of the Apostles, and that he travelled with Paul.',
    trait: 'Beloved Physician',
    effect: 'Persecution Shield and Peace Envoys cost 2 less here. Faith grows 10% faster here. Each paid mission here raises faith by 1 percentage point and eases Opposition by 2.',
    growth: 0.1, discounts: { shield: 2, peace: 2 }, faith: 0.01, calm: 2,
  },
  {
    id: 'priscilla', name: 'Sts Priscilla and Aquila', role: 'Teachers of the faith', historical: true, free: false, from: 49, until: 67,
    bio: 'This married couple worked and travelled with St Paul, welcomed a church into their home, and helped explain the way of God more accurately to Apollos (Acts 18; Romans 16:3–5).',
    trait: 'Open House',
    effect: 'Plant a Mission costs 2 less Grace. Faith grows 15% faster here, or 25% faster in Western Europe, Eastern Europe and the Middle East.',
    growth: 0.15, home: ['westernEurope', 'easternEurope', 'mena'], discounts: { plant: 2 },
  },
  {
    id: 'tomas', name: 'Tomás', role: 'Peacemaker', historical: false, free: false,
    bio: 'Tomás brings neighbours together for prayer and respectful conversation. He helps the missionary protect the dignity of every person and serve communities divided by conflict.',
    trait: 'Builder of Peace',
    effect: 'Peace Envoys and Open Doors cost 3 less here. Each paid mission here eases Opposition by 2 and Secular Drift by 1.',
    growth: 0, discounts: { peace: 3, open: 3 }, calm: 2, drift: 1,
  },
  {
    id: 'mackillop', name: 'St Mary MacKillop', role: 'Educator and Catechist', historical: true, free: false, from: 1866, until: 1909,
    bio: 'Mary MacKillop co-founded the Sisters of St Joseph of the Sacred Heart in 1866. The sisters opened schools and cared for people in need, especially in rural Australia and New Zealand.',
    trait: 'School of Faith',
    effect: 'Faith grows 15% faster here, and 25% faster in Oceania. Each paid mission here eases Secular Drift by 1.5. Answer the Critics costs 2 less here.',
    growth: 0.15, home: ['oceania'], discounts: { debate: 2 }, drift: 1.5,
  },
  {
    id: 'cabrini', name: 'St Frances Xavier Cabrini', role: 'Missionary Sister', historical: true, free: false, from: 1880, until: 1917,
    bio: 'Frances Xavier Cabrini founded the Missionary Sisters of the Sacred Heart of Jesus in 1880. She travelled widely, caring for migrants and the poor through schools, hospitals and orphanages.',
    trait: 'Welcome for Strangers',
    effect: 'Plant a Mission costs 2 less Grace. Persecution Shield lasts 60 days longer here. Faith grows 10% faster here, or 20% faster in North and South America. Each paid mission here eases Opposition by 2.',
    growth: 0.1, home: ['northAmerica', 'southAmerica'], discounts: { plant: 2 }, shieldDays: 60, calm: 2,
  },
  {
    id: 'drexel', name: 'St Katharine Drexel', role: 'Educator', historical: true, free: false, from: 1891, until: 1955,
    bio: 'Katharine Drexel founded the Sisters of the Blessed Sacrament in 1891. Their schools and missions served African American and Native American communities in the United States.',
    trait: 'Equal Dignity',
    effect: 'Local Mission Boost costs 2 less here. Faith grows 15% faster here, or 25% faster in North America.',
    growth: 0.15, home: ['northAmerica'], discounts: { boost: 2 },
  },
];

export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c])) as Record<CompanionId, CompanionDef>;
export const MAX_COMPANIONS = 3;


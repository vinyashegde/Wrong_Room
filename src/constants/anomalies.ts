import type { Anomaly } from '../types/game';

export const ANOMALIES: Anomaly[] = [
  {
    id: 'desk_chair_rotated',
    name: 'Desk Chair',
    difficulty: 'easy',
    description: 'The desk chair is turned 180 degrees, facing directly away from the desk.',
    normalDescription: 'A standard wooden desk chair, neatly tucked into the study desk.'
  },
  {
    id: 'kitchen_mug_missing',
    name: 'Red Mug',
    difficulty: 'easy',
    description: 'Wait... the red coffee mug that was on the counter is completely gone.',
    normalDescription: 'A bright red ceramic coffee mug sitting on the kitchen counter.'
  },
  {
    id: 'kitchen_cabinet_open',
    name: 'Kitchen Cabinet',
    difficulty: 'easy',
    description: 'The kitchen cabinet door is swung wide open. I am certain it was closed.',
    normalDescription: 'A closed wooden cabinet door above the kitchen counter.'
  },
  {
    id: 'tv_turned_on',
    name: 'Television',
    difficulty: 'easy',
    description: 'The television has turned on by itself. It is displaying loud static.',
    normalDescription: 'A black flat-screen television, turned off.'
  },
  {
    id: 'bedroom_light_off',
    name: 'Ceiling Light',
    difficulty: 'easy',
    description: 'The main bedroom ceiling light is off, leaving the corner completely dark.',
    normalDescription: 'A ceiling light fixture casting a warm, comforting light.'
  },
  {
    id: 'dining_chair_upside_down',
    name: 'Dining Chair',
    difficulty: 'medium',
    description: 'The wooden dining chair is placed completely upside down on top of the table.',
    normalDescription: 'A wooden dining chair tucked neatly under the dining table.'
  },
  {
    id: 'painting_inverted',
    name: 'Wall Painting',
    difficulty: 'medium',
    description: 'The landscape painting on the bedroom wall is hung completely upside down.',
    normalDescription: 'A wall painting depicting a serene green landscape.'
  },
  {
    id: 'painting_creepy',
    name: 'Wall Painting',
    difficulty: 'medium',
    description: 'The painting shows a dark, blood-red sky, and a pair of eyes staring directly at me.',
    normalDescription: 'A wall painting depicting a serene green landscape.'
  },
  {
    id: 'kitchen_mug_giant',
    name: 'Red Mug',
    difficulty: 'medium',
    description: 'The red coffee mug is abnormally giant! It is the size of a barrel.',
    normalDescription: 'A bright red ceramic coffee mug sitting on the kitchen counter.'
  },
  {
    id: 'clock_backwards',
    name: 'Wall Clock',
    difficulty: 'hard',
    description: 'The hands of the wall clock are spinning rapidly counter-clockwise!',
    normalDescription: 'A simple circular wall clock. The hands tick forward in real-time.'
  },
  {
    id: 'fan_missing',
    name: 'Ceiling Fan',
    difficulty: 'hard',
    description: 'The ceiling fan is completely gone! Only the bare ceiling hook remains.',
    normalDescription: 'A ceiling fan spinning slowly, circulating the air.'
  },
  {
    id: 'window_blood_sky',
    name: 'Window',
    difficulty: 'hard',
    description: 'The window looks out onto a void of pure blood-red darkness. Is that a giant eye?',
    normalDescription: 'A glass window showing the distant, sparkling city lights at night.'
  },
  {
    id: 'wall_blood_red',
    name: 'Bedroom Wall',
    difficulty: 'hard',
    description: 'The wall behind the bed has turned a deep, dripping blood red.',
    normalDescription: 'A neutral, cream-colored plaster bedroom wall.'
  },
  {
    id: 'bedroom_light_flickering',
    name: 'Ceiling Light',
    difficulty: 'medium',
    description: 'The ceiling light is flickering erratically, emitting a low electrical hum.',
    normalDescription: 'A ceiling light fixture casting a warm, comforting light.'
  },
  {
    id: 'kitchen_shadow_figure',
    name: 'Kitchen Corner',
    difficulty: 'hard',
    description: 'A tall, pitch-black shadow silhouette is standing in the corner of the kitchen...',
    normalDescription: 'A normal, empty kitchen corner near the counter.'
  }
];

// Helper to get default text for standard interactable items that don't have active anomalies
export const DEFAULT_OBJECT_DESCRIPTIONS: Record<string, string> = {
  bed: 'A clean single bed with a black blanket and white pillow.',
  exit_door: 'The main apartment exit door. Standard steel lock.',
  wardrobe: 'A heavy double-door wooden wardrobe for clothes. Closed.',
  study_desk: 'A dark wooden writing desk with some books stacked on it.',
  kitchen_sink: 'A stainless steel kitchen sink. It is empty and dry.',
  dining_table: 'A small wooden dining table. Good for one or two people.',
  bedside_table: 'A small drawer next to the bed. A lamp sits on top of it.'
};

export const getObjectNormalDescription = (objectId: string): string => {
  // Check if it matches an anomaly's base object name
  const match = ANOMALIES.find(a => a.id.startsWith(objectId) || objectId.startsWith(a.id.split('_')[0]));
  if (match) return match.normalDescription;
  return DEFAULT_OBJECT_DESCRIPTIONS[objectId] || 'A generic household object.';
};

export const getObjectName = (objectId: string): string => {
  // If it's a known anomaly target
  const match = ANOMALIES.find(a => a.id.startsWith(objectId) || objectId.startsWith(a.id.split('_')[0]));
  if (match) return match.name;
  
  // Custom mapping for normal elements
  const names: Record<string, string> = {
    bed: 'Bed',
    exit_door: 'Exit Door',
    wardrobe: 'Wardrobe',
    study_desk: 'Study Desk',
    kitchen_sink: 'Kitchen Sink',
    dining_table: 'Dining Table',
    bedside_table: 'Bedside Table'
  };
  
  return names[objectId] || 'Object';
};

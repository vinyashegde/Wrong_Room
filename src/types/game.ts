export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Anomaly {
  id: string;
  name: string;
  difficulty: Difficulty;
  description: string;      // Shown when inspect it while it IS anomalous
  normalDescription: string; // Shown when inspect it while it IS normal
}

export type GameStatus = 'start' | 'playing' | 'transitioning' | 'gameover' | 'victory';

export interface GameState {
  day: number;
  status: GameStatus;
  activeAnomalyId: string | 'none';
  reportedAnomalyId: string | null;
  inspectingId: string | null; // ID of the object currently hovered by player raycast
  isPointerLocked: boolean;
  jumpscareActive: boolean;
  subtitleText: string;
  subtitleActive: boolean;
  subtitleColorClass: string; // 'normal' | 'anomaly-found'
}

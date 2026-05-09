import { cardLabel } from '../core/cards';
import type { Card } from '../core/cards';

export function CardChip({ card, isBomb }: { card: Card; isBomb?: boolean }) {
  const classes = ['card-chip', card.color];
  if (card.suit === 'hearts' || card.suit === 'diamonds') classes.push('red');
  if (card.jokerColor === 'red') classes.push('red');
  if (isBomb) classes.push('bomb');
  return <span className={classes.join(' ')}>{cardLabel(card)}·{card.value}</span>;
}

import type { ItemId } from './portfolioItems';

export const mediaChapters: ItemId[] = ['projects', 'coffee', 'stlawrence'];
export const hasTourMedia = (id: ItemId) => mediaChapters.includes(id);

import { createCrudRouter } from '@/shared/crud/createCrudRouter';
import { createFunProjectSchema, updateFunProjectSchema } from './fun.validation';
import { FunProject } from './funProject.model';

export const funRouter = createCrudRouter({
  model: FunProject,
  resourceName: 'Fun project',
  createSchema: createFunProjectSchema,
  updateSchema: updateFunProjectSchema,
  order: [
    ['sortOrder', 'ASC'],
    ['id', 'ASC'],
  ],
  publicWhere: { status: 'published' },
});

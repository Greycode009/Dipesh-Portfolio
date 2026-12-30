import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/config/database';

/**
 * Something built just for fun, shown only at the mela in the rickshaw ride.
 * Kept apart from projects so that nothing on the main site can pick it up.
 */
export class FunProject extends Model<
  InferAttributes<FunProject>,
  InferCreationAttributes<FunProject>
> {
  declare id: CreationOptional<number>;
  declare title: string;
  declare description: string;
  declare image: CreationOptional<string | null>;
  declare playUrl: CreationOptional<string | null>;
  declare sourceUrl: CreationOptional<string | null>;
  declare status: CreationOptional<'draft' | 'published'>;
  declare sortOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

FunProject.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    image: { type: DataTypes.STRING(1024), allowNull: true },
    playUrl: { type: DataTypes.STRING(1024), allowNull: true },
    sourceUrl: { type: DataTypes.STRING(1024), allowNull: true },
    status: {
      type: DataTypes.ENUM('draft', 'published'),
      allowNull: false,
      defaultValue: 'published',
    },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'fun_projects' },
);

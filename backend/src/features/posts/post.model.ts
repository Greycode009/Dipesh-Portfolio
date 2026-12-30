import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/config/database';

/** A blog post. `body` is Markdown. */
export class Post extends Model<
  InferAttributes<Post>,
  InferCreationAttributes<Post>
> {
  declare id: CreationOptional<number>;
  declare slug: string;
  declare title: string;
  /** Shown in the list and as the preview text when a link is shared. */
  declare summary: string;
  declare body: string;
  declare coverImage: CreationOptional<string | null>;
  declare tags: CreationOptional<string[]>;
  declare date: string;
  declare status: CreationOptional<'draft' | 'published'>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Post.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    slug: { type: DataTypes.STRING, allowNull: false, unique: true },
    title: { type: DataTypes.STRING, allowNull: false },
    summary: { type: DataTypes.STRING(300), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    coverImage: { type: DataTypes.STRING(1024), allowNull: true },
    // JSON rather than ARRAY so the same model runs on SQLite and Postgres.
    tags: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM('draft', 'published'),
      allowNull: false,
      defaultValue: 'draft',
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'posts' },
);

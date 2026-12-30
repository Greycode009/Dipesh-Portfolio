import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/config/database';

/**
 * An uploaded picture, bytes and all. The host's disk is wiped on every
 * deploy, so the database is the one place an upload is safe.
 */
export class Image extends Model<
  InferAttributes<Image>,
  InferCreationAttributes<Image>
> {
  /** Hash of the bytes plus extension, so the same picture is stored once. */
  declare name: string;
  declare contentType: string;
  declare data: Buffer;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Image.init(
  {
    name: { type: DataTypes.STRING(64), primaryKey: true },
    contentType: { type: DataTypes.STRING(32), allowNull: false },
    data: { type: DataTypes.BLOB, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'images' },
);

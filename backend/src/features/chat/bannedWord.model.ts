import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '@/config/database';

/** A word the public chat refuses. Kept by the admin, never shown to visitors. */
export class BannedWord extends Model<
  InferAttributes<BannedWord>,
  InferCreationAttributes<BannedWord>
> {
  declare id: CreationOptional<number>;
  /** Lowercase. A * at the end stands for any ending. */
  declare word: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

BannedWord.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    word: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'banned_words' },
);

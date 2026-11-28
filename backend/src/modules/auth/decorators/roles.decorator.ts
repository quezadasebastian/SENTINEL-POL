import { SetMetadata } from '@nestjs/common';
import { AppRole } from '../interfaces/auth-user.interface';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);

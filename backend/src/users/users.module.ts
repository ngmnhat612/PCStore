import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';

@Module({
    imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
    controllers: [UsersController, AdminUsersController],
    providers: [UsersService, AdminUsersService],
    // AuthModule (bước sau) sẽ import UsersModule để dùng UsersService
    exports: [UsersService, MongooseModule],
})
export class UsersModule { }
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import { UsersService } from './users.service';

@Module({
    imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
    providers: [UsersService],
    // AuthModule (bước sau) sẽ import UsersModule để dùng UsersService
    exports: [UsersService, MongooseModule],
})
export class UsersModule { }
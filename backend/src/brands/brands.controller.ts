import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BrandsService } from './brands.service';

@ApiTags('brands')
@Controller('brands')
export class BrandsController {
    constructor(private readonly brandsService: BrandsService) { }

    @Get()
    @ApiOperation({ summary: 'Danh sách hãng (cho bộ lọc brand)' })
    findAll() {
        return this.brandsService.findAll();
    }
}
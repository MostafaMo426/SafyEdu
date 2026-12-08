import { Module } from '@nestjs/common';
import { FinanceModule } from '../finance/finance.module';
import { DietaryController } from './controllers/dietary.controller';
import { CanteenController } from './controllers/canteen.controller';
import { CatalogueController } from './controllers/catalogue.controller';
import { CatalogueService } from './services/catalogue.service';

@Module({
  imports: [FinanceModule],
  controllers: [DietaryController, CanteenController, CatalogueController],
  providers: [CatalogueService],
})
export class CanteenModule {}

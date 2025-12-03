import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";

const {
  CORS_ALLOWED_ORIGINS = "http://localhost:3000",
  CORS_ALLOWED_METHODS = "GET,HEAD,PUT,PATCH,POST,DELETE",
} = process.env;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: CORS_ALLOWED_ORIGINS.split(","),
    methods: CORS_ALLOWED_METHODS,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  try {
    await app.listen(process.env.PORT || 3001);
    console.log(`Application is running on: ${await app.getUrl()}`);
  } catch (error) {
    console.error("Failed to start application:", error);
  }
}

void bootstrap();

-- Un mismo correo puede volver a postular más adelante (por ejemplo, tras
-- ser rechazado), así que dejamos de exigir que el correo sea único.
DROP INDEX "Postulacion_email_key";

-- CreateIndex
CREATE INDEX "Postulacion_email_idx" ON "Postulacion"("email");

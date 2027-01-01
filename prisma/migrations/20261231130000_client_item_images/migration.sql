-- Up to 5 photos per mockup: photos move to their own table.

-- CreateTable
CREATE TABLE "ClientItemImage" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "imageType" TEXT NOT NULL,
    "imageData" BYTEA NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientItemImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClientItemImage_itemId_idx" ON "ClientItemImage"("itemId");

-- AddForeignKey
ALTER TABLE "ClientItemImage" ADD CONSTRAINT "ClientItemImage_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ClientItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Keep each existing mockup's photo as its first photo.
INSERT INTO "ClientItemImage" ("id", "itemId", "imageType", "imageData", "sortOrder", "createdAt")
SELECT md5(random()::text || "id"), "id", "imageType", "imageData", 0, "createdAt" FROM "ClientItem";

-- DropColumns (the photo now lives in ClientItemImage)
ALTER TABLE "ClientItem" DROP COLUMN "imageData", DROP COLUMN "imageType";

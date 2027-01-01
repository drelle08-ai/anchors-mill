-- CreateTable
CREATE TABLE "ClientPage" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "clientEmail" TEXT NOT NULL,
    "intro" TEXT,
    "passwordHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientItem" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "garment" TEXT NOT NULL,
    "brand" TEXT,
    "color" TEXT,
    "description" TEXT,
    "priceCents" INTEGER NOT NULL,
    "imageType" TEXT NOT NULL,
    "imageData" BYTEA NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientMessage" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "fromClient" BOOLEAN NOT NULL,
    "body" TEXT NOT NULL,
    "imageType" TEXT,
    "imageData" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientPage_slug_key" ON "ClientPage"("slug");

-- CreateIndex
CREATE INDEX "ClientPage_expiresAt_idx" ON "ClientPage"("expiresAt");

-- CreateIndex
CREATE INDEX "ClientItem_pageId_idx" ON "ClientItem"("pageId");

-- CreateIndex
CREATE INDEX "ClientMessage_pageId_createdAt_idx" ON "ClientMessage"("pageId", "createdAt");

-- AddForeignKey
ALTER TABLE "ClientItem" ADD CONSTRAINT "ClientItem_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "ClientPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientMessage" ADD CONSTRAINT "ClientMessage_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "ClientPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;


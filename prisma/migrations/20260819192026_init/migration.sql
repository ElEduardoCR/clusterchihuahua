-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT,
    "jobTitle" TEXT,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "canSignLegal" BOOLEAN NOT NULL DEFAULT false,
    "isPlatformAdmin" BOOLEAN NOT NULL DEFAULT false,
    "emailVerifiedAt" DATETIME,
    "lastLoginAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "workshopId" TEXT,
    CONSTRAINT "users_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "expiresAt" DATETIME NOT NULL,
    "revokedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "workshops" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "tradeName" TEXT NOT NULL,
    "rfc" TEXT,
    "description" TEXT,
    "foundedYear" INTEGER,
    "employeeCount" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'Chihuahua',
    "address" TEXT,
    "postalCode" TEXT,
    "latitude" REAL,
    "longitude" REAL,
    "website" TEXT,
    "phone" TEXT,
    "contactEmail" TEXT,
    "logoPath" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "verifiedAt" DATETIME,
    "verifiedById" TEXT,
    "rejectionReason" TEXT,
    "acceptsNdaWork" BOOLEAN NOT NULL DEFAULT true,
    "exportControlAware" BOOLEAN NOT NULL DEFAULT false,
    "itarRegistered" BOOLEAN NOT NULL DEFAULT false,
    "acceptsRfq" BOOLEAN NOT NULL DEFAULT true,
    "minOrderCents" INTEGER,
    "avgLeadTimeDays" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "capabilities" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "workshop_capabilities" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workshopId" TEXT NOT NULL,
    "capabilityId" TEXT NOT NULL,
    "notes" TEXT,
    "maxLengthMm" REAL,
    "maxWidthMm" REAL,
    "maxHeightMm" REAL,
    "toleranceMm" REAL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "workshop_capabilities_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "workshop_capabilities_capabilityId_fkey" FOREIGN KEY ("capabilityId") REFERENCES "capabilities" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "certifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "issuingBody" TEXT,
    "description" TEXT
);

-- CreateTable
CREATE TABLE "workshop_certifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workshopId" TEXT NOT NULL,
    "certificationId" TEXT NOT NULL,
    "certificateNumber" TEXT,
    "issuedAt" DATETIME,
    "expiresAt" DATETIME,
    "documentPath" TEXT,
    "verifiedAt" DATETIME,
    CONSTRAINT "workshop_certifications_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "workshop_certifications_certificationId_fkey" FOREIGN KEY ("certificationId") REFERENCES "certifications" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "materials" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "family" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "workshop_materials" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workshopId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    CONSTRAINT "workshop_materials_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "workshop_materials_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "materials" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "equipment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workshopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "brand" TEXT,
    "model" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "axes" INTEGER,
    "travelXMm" REAL,
    "travelYMm" REAL,
    "travelZMm" REAL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "equipment_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "rfqs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "folio" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'DIRECT',
    "visibility" TEXT NOT NULL DEFAULT 'PRIVATE',
    "buyerWorkshopId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "publicSummary" TEXT NOT NULL,
    "privateDetails" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "processType" TEXT,
    "quantity" INTEGER,
    "unit" TEXT NOT NULL DEFAULT 'pza',
    "targetPriceCents" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'MXN',
    "budgetVisible" BOOLEAN NOT NULL DEFAULT false,
    "deliveryCity" TEXT,
    "deliveryState" TEXT,
    "incoterm" TEXT,
    "requiredDeliveryAt" DATETIME,
    "publishedAt" DATETIME,
    "closesAt" DATETIME,
    "questionsCloseAt" DATETIME,
    "awardedAt" DATETIME,
    "cancelledAt" DATETIME,
    "cancelReason" TEXT,
    "evaluationCriteria" TEXT,
    "allowPartialQuotes" BOOLEAN NOT NULL DEFAULT false,
    "requiresNda" BOOLEAN NOT NULL DEFAULT false,
    "ndaTemplateId" TEXT,
    "ndaExtraClauses" TEXT,
    "ndaTermMonths" INTEGER DEFAULT 36,
    "exportControlRegime" TEXT NOT NULL DEFAULT 'NONE',
    "exportControlNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "awardedQuoteId" TEXT,
    CONSTRAINT "rfqs_buyerWorkshopId_fkey" FOREIGN KEY ("buyerWorkshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "rfqs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "rfqs_ndaTemplateId_fkey" FOREIGN KEY ("ndaTemplateId") REFERENCES "nda_templates" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "rfq_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "lineNumber" INTEGER NOT NULL,
    "partNumber" TEXT,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pza',
    "material" TEXT,
    "process" TEXT,
    "toleranceMm" REAL,
    "finish" TEXT,
    "notes" TEXT,
    "isConfidential" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "rfq_items_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "rfq_capabilities" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "capabilityId" TEXT NOT NULL,
    CONSTRAINT "rfq_capabilities_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "rfq_capabilities_capabilityId_fkey" FOREIGN KEY ("capabilityId") REFERENCES "capabilities" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "rfq_invitations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "viewedAt" DATETIME,
    "respondedAt" DATETIME,
    "declineReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rfq_invitations_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "rfq_invitations_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "rfq_invitations_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "nda_templates" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "workshopId" TEXT,
    "createdById" TEXT,
    "bodyMarkdown" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "governingLaw" TEXT NOT NULL DEFAULT 'Estados Unidos Mexicanos',
    "jurisdiction" TEXT NOT NULL DEFAULT 'Chihuahua, Chihuahua',
    "defaultTermMonths" INTEGER NOT NULL DEFAULT 36,
    "penaltyCents" INTEGER,
    "isPlatformDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "nda_templates_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "nda_templates_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "nda_acceptances" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "signerName" TEXT NOT NULL,
    "signerTitle" TEXT NOT NULL,
    "signerEmail" TEXT NOT NULL,
    "workshopLegalName" TEXT NOT NULL,
    "workshopRfc" TEXT,
    "renderedText" TEXT NOT NULL,
    "documentHash" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CLICKWRAP',
    "acceptedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME,
    "revokedAt" DATETIME,
    "revokeReason" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "evidenceHash" TEXT,
    "nom151ReceiptPath" TEXT,
    "nom151IssuedAt" DATETIME,
    "signedDocumentPath" TEXT,
    CONSTRAINT "nda_acceptances_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "nda_acceptances_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "nda_acceptances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "nda_acceptances_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "nda_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "nda_acceptance_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "acceptanceId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "nda_acceptance_events_acceptanceId_fkey" FOREIGN KEY ("acceptanceId") REFERENCES "nda_acceptances" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storagePath" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "confidentiality" TEXT NOT NULL DEFAULT 'NDA_PROTECTED',
    "isExportControlled" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "watermarkOnDownload" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "attachments_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "attachments_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "asset_access_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "attachmentId" TEXT,
    "rfqId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "asset_access_logs_attachmentId_fkey" FOREIGN KEY ("attachmentId") REFERENCES "attachments" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "asset_access_logs_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "asset_access_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "asset_access_logs_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "folio" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "totalCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MXN',
    "taxIncluded" BOOLEAN NOT NULL DEFAULT false,
    "leadTimeDays" INTEGER NOT NULL,
    "validUntil" DATETIME,
    "paymentTerms" TEXT,
    "incoterm" TEXT,
    "notes" TEXT,
    "buyerFeedback" TEXT,
    "submittedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "quotes_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "quotes_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "quotes_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "quote_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quoteId" TEXT NOT NULL,
    "rfqItemId" TEXT NOT NULL,
    "unitPriceCents" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "leadTimeDays" INTEGER,
    "notes" TEXT,
    CONSTRAINT "quote_items_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "quotes" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "quote_items_rfqItemId_fkey" FOREIGN KEY ("rfqItemId") REFERENCES "rfq_items" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "rfq_questions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "askedByWorkshopId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answeredAt" DATETIME,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rfq_questions_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "rfq_questions_askedByWorkshopId_fkey" FOREIGN KEY ("askedByWorkshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "messages" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfqId" TEXT NOT NULL,
    "quoteId" TEXT,
    "fromWorkshopId" TEXT NOT NULL,
    "toWorkshopId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "messages_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "quotes" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_fromWorkshopId_fkey" FOREIGN KEY ("fromWorkshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_toWorkshopId_fkey" FOREIGN KEY ("toWorkshopId") REFERENCES "workshops" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "link" TEXT,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorUserId" TEXT,
    "actorWorkshopId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "audit_logs_actorWorkshopId_fkey" FOREIGN KEY ("actorWorkshopId") REFERENCES "workshops" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_workshopId_idx" ON "users"("workshopId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_tokenHash_key" ON "sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "workshops_slug_key" ON "workshops"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "workshops_rfc_key" ON "workshops"("rfc");

-- CreateIndex
CREATE INDEX "workshops_status_idx" ON "workshops"("status");

-- CreateIndex
CREATE INDEX "workshops_city_idx" ON "workshops"("city");

-- CreateIndex
CREATE UNIQUE INDEX "capabilities_code_key" ON "capabilities"("code");

-- CreateIndex
CREATE INDEX "capabilities_category_idx" ON "capabilities"("category");

-- CreateIndex
CREATE INDEX "workshop_capabilities_capabilityId_idx" ON "workshop_capabilities"("capabilityId");

-- CreateIndex
CREATE UNIQUE INDEX "workshop_capabilities_workshopId_capabilityId_key" ON "workshop_capabilities"("workshopId", "capabilityId");

-- CreateIndex
CREATE UNIQUE INDEX "certifications_code_key" ON "certifications"("code");

-- CreateIndex
CREATE UNIQUE INDEX "workshop_certifications_workshopId_certificationId_key" ON "workshop_certifications"("workshopId", "certificationId");

-- CreateIndex
CREATE UNIQUE INDEX "materials_code_key" ON "materials"("code");

-- CreateIndex
CREATE UNIQUE INDEX "workshop_materials_workshopId_materialId_key" ON "workshop_materials"("workshopId", "materialId");

-- CreateIndex
CREATE INDEX "equipment_workshopId_idx" ON "equipment"("workshopId");

-- CreateIndex
CREATE UNIQUE INDEX "rfqs_folio_key" ON "rfqs"("folio");

-- CreateIndex
CREATE UNIQUE INDEX "rfqs_awardedQuoteId_key" ON "rfqs"("awardedQuoteId");

-- CreateIndex
CREATE INDEX "rfqs_kind_status_idx" ON "rfqs"("kind", "status");

-- CreateIndex
CREATE INDEX "rfqs_buyerWorkshopId_idx" ON "rfqs"("buyerWorkshopId");

-- CreateIndex
CREATE INDEX "rfqs_closesAt_idx" ON "rfqs"("closesAt");

-- CreateIndex
CREATE UNIQUE INDEX "rfq_items_rfqId_lineNumber_key" ON "rfq_items"("rfqId", "lineNumber");

-- CreateIndex
CREATE UNIQUE INDEX "rfq_capabilities_rfqId_capabilityId_key" ON "rfq_capabilities"("rfqId", "capabilityId");

-- CreateIndex
CREATE INDEX "rfq_invitations_workshopId_status_idx" ON "rfq_invitations"("workshopId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "rfq_invitations_rfqId_workshopId_key" ON "rfq_invitations"("rfqId", "workshopId");

-- CreateIndex
CREATE UNIQUE INDEX "nda_templates_workshopId_name_version_key" ON "nda_templates"("workshopId", "name", "version");

-- CreateIndex
CREATE INDEX "nda_acceptances_workshopId_idx" ON "nda_acceptances"("workshopId");

-- CreateIndex
CREATE UNIQUE INDEX "nda_acceptances_rfqId_workshopId_key" ON "nda_acceptances"("rfqId", "workshopId");

-- CreateIndex
CREATE INDEX "nda_acceptance_events_acceptanceId_idx" ON "nda_acceptance_events"("acceptanceId");

-- CreateIndex
CREATE INDEX "attachments_rfqId_idx" ON "attachments"("rfqId");

-- CreateIndex
CREATE INDEX "asset_access_logs_rfqId_idx" ON "asset_access_logs"("rfqId");

-- CreateIndex
CREATE INDEX "asset_access_logs_attachmentId_idx" ON "asset_access_logs"("attachmentId");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_folio_key" ON "quotes"("folio");

-- CreateIndex
CREATE INDEX "quotes_workshopId_status_idx" ON "quotes"("workshopId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_rfqId_workshopId_key" ON "quotes"("rfqId", "workshopId");

-- CreateIndex
CREATE UNIQUE INDEX "quote_items_quoteId_rfqItemId_key" ON "quote_items"("quoteId", "rfqItemId");

-- CreateIndex
CREATE INDEX "rfq_questions_rfqId_idx" ON "rfq_questions"("rfqId");

-- CreateIndex
CREATE INDEX "messages_rfqId_idx" ON "messages"("rfqId");

-- CreateIndex
CREATE INDEX "messages_toWorkshopId_readAt_idx" ON "messages"("toWorkshopId", "readAt");

-- CreateIndex
CREATE INDEX "notifications_userId_readAt_idx" ON "notifications"("userId", "readAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- Add granular sub-account access list to OrganizationMember.
-- Existing memberships keep an empty list (= default: no implicit access
-- to sub-accounts for non-owner members). The agency owner always has
-- full access via the ownership check in userHasOrgAccess.

ALTER TABLE "OrganizationMember" ADD COLUMN "allowedSubAccountIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

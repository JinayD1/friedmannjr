"use client";

import { ClientProfile, AccountData, Thresholds } from "@/types";

interface ClientSnapshotProps {
  profile: ClientProfile;
  accounts: AccountData;
  thresholds: Thresholds;
}

/**
 * Client Snapshot Component
 *
 * Displays key client information at a glance:
 * - Demographics (age, province, income)
 * - Account balances and contribution room (only if provided)
 * - Key thresholds (only if explicitly extracted from plan)
 *
 * Architecture Decision: Values are only shown if they were explicitly
 * extracted from the plan text. Empty/zero values indicate data was
 * not available in the source document.
 */
export default function ClientSnapshot({
  profile,
  accounts,
  thresholds,
}: ClientSnapshotProps) {
  const formatCurrency = (amount: number | undefined): string => {
    if (amount === undefined || amount === null) return "—";
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const provinceNames: Record<string, string> = {
    ON: "Ontario",
    BC: "British Columbia",
    AB: "Alberta",
    QC: "Quebec",
    MB: "Manitoba",
    SK: "Saskatchewan",
    NS: "Nova Scotia",
    NB: "New Brunswick",
    NL: "Newfoundland & Labrador",
    PE: "Prince Edward Island",
    NT: "Northwest Territories",
    YT: "Yukon",
    NU: "Nunavut",
  };

  // Check what data we have
  const hasAccounts = accounts.rrspBalance !== undefined ||
    accounts.tfsaBalance !== undefined ||
    accounts.nonRegisteredBalance !== undefined ||
    accounts.rrspRoom !== undefined ||
    accounts.tfsaRoom !== undefined;

  const hasThresholds = thresholds.marginalTaxRate !== undefined ||
    thresholds.oasClawbackThreshold !== undefined;

  return (
    <div className="card p-6">
      {/* Data source notice */}
      <div className="mb-4 text-xs text-neutral-500 flex items-center gap-2">
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        Values shown are extracted from advisor-provided plan notes
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Demographics */}
        <div>
          <h3 className="text-sm font-medium text-neutral-500 uppercase tracking-wide mb-3">
            Client Profile
          </h3>
          <dl className="space-y-2">
            {profile.name && profile.name !== "Client" && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">Name</dt>
                <dd className="font-medium text-neutral-900">{profile.name}</dd>
              </div>
            )}
            {profile.age > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">Age</dt>
                <dd className="font-medium text-neutral-900">{profile.age}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-neutral-600">Province</dt>
              <dd className="font-medium text-neutral-900">
                {provinceNames[profile.province] || profile.province}
              </dd>
            </div>
            {profile.income > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">Annual Income</dt>
                <dd className="font-medium text-neutral-900">
                  {formatCurrency(profile.income)}
                </dd>
              </div>
            )}
            {profile.retirementAge > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">Target Retirement</dt>
                <dd className="font-medium text-neutral-900">
                  Age {profile.retirementAge}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Account Summary - Only show if we have data */}
        {hasAccounts && (
          <div>
            <h3 className="text-sm font-medium text-neutral-500 uppercase tracking-wide mb-3">
              Accounts
            </h3>
            <dl className="space-y-2">
              {accounts.rrspBalance !== undefined && (
                <div className="flex justify-between">
                  <dt className="text-neutral-600">RRSP Balance</dt>
                  <dd className="font-medium text-neutral-900">
                    {formatCurrency(accounts.rrspBalance)}
                  </dd>
                </div>
              )}
              {accounts.rrspRoom !== undefined && (
                <div className="flex justify-between">
                  <dt className="text-neutral-600">RRSP Room</dt>
                  <dd className="font-medium text-green-700">
                    {formatCurrency(accounts.rrspRoom)}
                  </dd>
                </div>
              )}
              {accounts.tfsaBalance !== undefined && (
                <div className="flex justify-between">
                  <dt className="text-neutral-600">TFSA Balance</dt>
                  <dd className="font-medium text-neutral-900">
                    {formatCurrency(accounts.tfsaBalance)}
                  </dd>
                </div>
              )}
              {accounts.tfsaRoom !== undefined && (
                <div className="flex justify-between">
                  <dt className="text-neutral-600">TFSA Room</dt>
                  <dd className="font-medium text-green-700">
                    {formatCurrency(accounts.tfsaRoom)}
                  </dd>
                </div>
              )}
              {accounts.nonRegisteredBalance !== undefined && (
                <div className="flex justify-between">
                  <dt className="text-neutral-600">Non-Registered</dt>
                  <dd className="font-medium text-neutral-900">
                    {formatCurrency(accounts.nonRegisteredBalance)}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {/* Key Thresholds - Only show if explicitly provided */}
        {hasThresholds && (
          <div>
            <h3 className="text-sm font-medium text-neutral-500 uppercase tracking-wide mb-3">
              Key Thresholds
              <span className="ml-2 text-xs font-normal text-neutral-400">
                (from plan)
              </span>
            </h3>
            <dl className="space-y-2">
              {thresholds.marginalTaxRate !== undefined && (
                <div className="flex justify-between">
                  <dt className="text-neutral-600">Marginal Tax Rate</dt>
                  <dd className="font-medium text-neutral-900">
                    {thresholds.marginalTaxRate}%
                  </dd>
                </div>
              )}
              {thresholds.oasClawbackThreshold !== undefined && (
                <>
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">OAS Clawback</dt>
                    <dd className="font-medium text-neutral-900">
                      {formatCurrency(thresholds.oasClawbackThreshold)}
                    </dd>
                  </div>
                  {thresholds.isOasClawbackApplicable !== undefined && (
                    <div className="flex justify-between">
                      <dt className="text-neutral-600">OAS Risk</dt>
                      <dd>
                        {thresholds.isOasClawbackApplicable ? (
                          <span className="badge-yellow">Applicable</span>
                        ) : (
                          <span className="badge-green">Not Applicable</span>
                        )}
                      </dd>
                    </div>
                  )}
                </>
              )}
            </dl>
          </div>
        )}

        {/* Show placeholder if no accounts or thresholds */}
        {!hasAccounts && !hasThresholds && (
          <div className="md:col-span-2">
            <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-4 text-center">
              <p className="text-sm text-neutral-500">
                Account balances and thresholds will appear here when extracted from plan notes.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ca-pr-citizenship",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "C",
    "D"
  ],
  "LAW_META": {
    "region": "CA",
    "jurisdiction": "CA-FED",
    "taxYear": 2026,
    "effectiveFrom": "2017-10-11",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Immigration, Refugees and Citizenship Canada (IRCC)",
    "officialUrl": "https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/status.html",
    "checkedAt": "2026-12-31",
    "timeZone": "America/Toronto",
    "sources": [
      "Citizenship Act s. 5(1)(c) — Physical Presence Calculator (1,095 days in 5 years; pre-PR 0.5x credit capped at 365 days; effective 2017-10-11)",
      "IRPA s. 28 — Permanent Resident Status (730-day residency obligation in every 5-year period)"
    ],
    "exclusions": [
      "Local estimation only — not legal or immigration advice.",
      "Does not model statutory exceptions abroad (e.g. accompanying a Canadian citizen spouse, qualifying Canadian business/public service employment under IRPA s. 28(2)(a)(ii)-(iv))."
    ],
    "assumptions": [
      "Both departure and return days count as days physically present in Canada; overlapping trips are merged in calc.js before passing integer day counts to the statutory engine.",
      "Authorized pre-PR temporary resident/protected person days count at 0.5x (preserving exact 0.5-day increments via tenths) and are strictly capped at 365.0 days.",
      "Upper input bound is 1,827 calendar days to safely represent 5-year windows spanning two leap days (e.g. 2020-01-01 to 2024-12-31)."
    ]
  },
  "ruleSets": [
    {
      "id": "ca-ircc-2017-c6",
      "from": "2017-10-11",
      "paramsRef": "caIrcc2017"
    }
  ],
  "format": {
    "currency": "XXX",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "prPhysicalDaysIn5y",
      "type": "integer",
      "min": "0",
      "max": "1827",
      "default": "730",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "prePrTempDaysIn5y",
      "type": "integer",
      "min": "0",
      "max": "1827",
      "default": "730",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "caIrcc2017": {
      "maxWindowDays": "1827",
      "prTargetDays": "730",
      "citizenshipTargetTenths": "10950",
      "prePrWeightTenths": "5",
      "prePrCreditCapTenths": "3650",
      "prePrMaxUsefulDays": "730"
    }
  },
  "nodes": [
    {
      "id": "checkedPrDays",
      "op": "round.clamp",
      "args": [
        "$in.prPhysicalDaysIn5y"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxWindowDays",
      "errorField": "prPhysicalDaysIn5y"
    },
    {
      "id": "checkedPrePrDays",
      "op": "round.clamp",
      "args": [
        "$in.prePrTempDaysIn5y"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxWindowDays",
      "errorField": "prePrTempDaysIn5y"
    },
    {
      "id": "prePrCreditRawTenths",
      "op": "math.mul",
      "args": [
        "$n.checkedPrePrDays",
        "$p.prePrWeightTenths"
      ]
    },
    {
      "id": "prePrCreditTenths",
      "op": "math.min",
      "args": [
        "$n.prePrCreditRawTenths",
        "$p.prePrCreditCapTenths"
      ]
    },
    {
      "id": "prePrCreditCapped",
      "op": "logic.gt",
      "args": [
        "$n.prePrCreditRawTenths",
        "$p.prePrCreditCapTenths"
      ]
    },
    {
      "id": "prePrDaysAboveCap",
      "op": "math.sub",
      "args": [
        "$n.checkedPrePrDays",
        "$p.prePrMaxUsefulDays"
      ]
    },
    {
      "id": "prePrDaysLostToCap",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.prePrDaysAboveCap"
      ]
    },
    {
      "id": "prDaysTenths",
      "op": "math.mul",
      "args": [
        "$n.checkedPrDays",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "totalCitizenshipTenths",
      "op": "math.add",
      "args": [
        "$n.prDaysTenths",
        "$n.prePrCreditTenths"
      ]
    },
    {
      "id": "prObligationMet",
      "op": "logic.gte",
      "args": [
        "$n.checkedPrDays",
        "$p.prTargetDays"
      ]
    },
    {
      "id": "prBufferDays",
      "op": "math.sub",
      "args": [
        "$n.checkedPrDays",
        "$p.prTargetDays"
      ]
    },
    {
      "id": "prDeficitRaw",
      "op": "math.sub",
      "args": [
        "$p.prTargetDays",
        "$n.checkedPrDays"
      ]
    },
    {
      "id": "prDaysRemaining",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.prDeficitRaw"
      ]
    },
    {
      "id": "citizenshipTotalMet",
      "op": "logic.gte",
      "args": [
        "$n.totalCitizenshipTenths",
        "$p.citizenshipTargetTenths"
      ]
    },
    {
      "id": "citizenshipEligible",
      "op": "logic.and",
      "args": [
        "$n.citizenshipTotalMet",
        "$n.prObligationMet"
      ]
    },
    {
      "id": "citizenshipDeficitRawTenths",
      "op": "math.sub",
      "args": [
        "$p.citizenshipTargetTenths",
        "$n.totalCitizenshipTenths"
      ]
    },
    {
      "id": "citizenshipDaysRemainingTenths",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.citizenshipDeficitRawTenths"
      ]
    }
  ],
  "outputs": [
    {
      "id": "prPhysicalDaysIn5y",
      "ref": "$n.checkedPrDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "prePrTempDaysIn5y",
      "ref": "$n.checkedPrePrDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "prePrCreditTenths",
      "ref": "$n.prePrCreditTenths",
      "type": "decimal",
      "scale": 1,
      "unit": "days"
    },
    {
      "id": "prePrCreditCapped",
      "ref": "$n.prePrCreditCapped",
      "type": "boolean"
    },
    {
      "id": "prePrDaysLostToCap",
      "ref": "$n.prePrDaysLostToCap",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "totalCitizenshipTenths",
      "ref": "$n.totalCitizenshipTenths",
      "type": "decimal",
      "scale": 1,
      "unit": "days"
    },
    {
      "id": "citizenshipEligible",
      "ref": "$n.citizenshipEligible",
      "type": "boolean"
    },
    {
      "id": "citizenshipDaysRemainingTenths",
      "ref": "$n.citizenshipDaysRemainingTenths",
      "type": "decimal",
      "scale": 1,
      "unit": "days"
    },
    {
      "id": "prObligationMet",
      "ref": "$n.prObligationMet",
      "type": "boolean"
    },
    {
      "id": "prBufferDays",
      "ref": "$n.prBufferDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "prDaysRemaining",
      "ref": "$n.prDaysRemaining",
      "type": "integer",
      "unit": "days"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "prPhysicalDaysIn5y",
          "totalCitizenshipTenths"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "none",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "CA-IRCC-CASE1-1095-PR-ONLY",
      "CA-IRCC-CASE2-730-PR-730-PRE",
      "CA-IRCC-CASE3-730-PR-1000-PRE-CAP",
      "CA-IRCC-CASE4-700-PR-800-PRE-INELIGIBLE",
      "CA-IRCC-CASE5-730-PR-0-PRE-PR-ONLY",
      "CA-IRCC-ODD-PRE-PR-HALF-DAY",
      "CA-IRCC-DOUBLE-LEAP-1827-DAYS"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));

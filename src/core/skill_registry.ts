/**
 * Skill Registry
 * 
 * Skills are discoverable capabilities the agent can invoke.
 * Each skill has metadata so agents can understand what it does
 * without needing hardcoded knowledge.
 */

export interface SkillParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  description: string;
}

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  phase: 'product' | 'personas' | 'regions' | 'targets' | 'contacts' | 'outreach' | 'any';
  parameters: SkillParameter[];
  returns: string;
  example?: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  description: string;
  skills: SkillDefinition[];
}

/**
 * All available skills, organized by category.
 * Agents can query this to discover what they can do.
 */
export const SKILL_REGISTRY: SkillCategory[] = [
  {
    id: 'state',
    name: 'State & Status',
    description: 'Query the current state of the outbound operation',
    skills: [
      {
        id: 'getStatus',
        name: 'Get Status',
        description: 'Returns the current state including phase, counts, and next suggested action.',
        phase: 'any',
        parameters: [],
        returns: 'OutboundState object with phase, product, personas, regions, targets, contacts counts',
        example: 'getStatus() → { phase: "regions", hasProduct: true, personaCount: 2, ... }'
      },
      {
        id: 'getNextAction',
        name: 'Get Next Suggested Action',
        description: 'Based on current state, suggests what the agent should do next.',
        phase: 'any',
        parameters: [],
        returns: 'String describing the recommended next step'
      }
    ]
  },
  {
    id: 'product',
    name: 'Product/Offer',
    description: 'Define what you\'re selling',
    skills: [
      {
        id: 'setProduct',
        name: 'Set Product',
        description: 'Define the product or offer you\'re selling. This is the foundation.',
        phase: 'product',
        parameters: [
          { name: 'name', type: 'string', required: true, description: 'Product/service name' },
          { name: 'description', type: 'string', required: true, description: 'What it does' },
          { name: 'valueProp', type: 'string', required: true, description: 'Why someone would buy' },
          { name: 'differentiator', type: 'string', required: false, description: 'Why you vs alternatives' },
          { name: 'pricingModel', type: 'string', required: false, description: 'How it\'s priced' }
        ],
        returns: 'Product ID (string)',
        example: 'setProduct({ name: "Custom Software", description: "Bespoke apps for accounting firms", valueProp: "Integrates with existing systems" })'
      },
      {
        id: 'getProduct',
        name: 'Get Product',
        description: 'Returns the current product definition.',
        phase: 'any',
        parameters: [],
        returns: 'Product object or null'
      }
    ]
  },
  {
    id: 'personas',
    name: 'Personas',
    description: 'Define who you\'re targeting (business buyer personas and partner personas)',
    skills: [
      {
        id: 'addPersona',
        name: 'Add Persona',
        description: 'Add a target buyer persona. You can have multiple personas (e.g., CTO, VP Sales).',
        phase: 'personas',
        parameters: [
          { name: 'title', type: 'string', required: true, description: 'Job title (e.g., "Managing Partner")' },
          { name: 'description', type: 'string', required: true, description: 'Who they are, what they do' },
          { name: 'painPoints', type: 'string', required: false, description: 'Problems they face' },
          { name: 'goals', type: 'string', required: false, description: 'What they\'re trying to achieve' },
          { name: 'objections', type: 'string', required: false, description: 'Common objections they raise' },
          { name: 'triggers', type: 'string', required: false, description: 'Events that trigger buying' }
        ],
        returns: 'Persona ID (string)',
        example: 'addPersona({ title: "Managing Partner", description: "Runs a 10-50 person accounting firm", painPoints: "Disconnected systems, manual processes" })'
      },
      {
        id: 'getPersonas',
        name: 'Get Personas',
        description: 'Returns all defined personas.',
        phase: 'any',
        parameters: [],
        returns: 'Array of persona objects'
      },
      {
        id: 'addPartnerPersona',
        name: 'Add Partner Persona',
        description: 'Add a partner-side persona (e.g., Agency Owner, Partnerships Lead) separate from business buyer personas.',
        phase: 'personas',
        parameters: [
          { name: 'title', type: 'string', required: true, description: 'Role title (e.g., "Agency Owner")' },
          { name: 'description', type: 'string', required: true, description: 'Who they are and what they own in partner motions' },
          { name: 'painPoints', type: 'string', required: false, description: 'Partnership problems they face' },
          { name: 'goals', type: 'string', required: false, description: 'Partnership outcomes they want' },
          { name: 'objections', type: 'string', required: false, description: 'Common objections or concerns' },
          { name: 'triggers', type: 'string', required: false, description: 'Events that trigger partnership urgency' }
        ],
        returns: 'Partner persona ID (string)'
      },
      {
        id: 'getPartnerPersonas',
        name: 'Get Partner Personas',
        description: 'Returns all defined partner personas.',
        phase: 'any',
        parameters: [],
        returns: 'Array of partner persona objects'
      }
    ]
  },
  {
    id: 'regions',
    name: 'Regions',
    description: 'Market segments. Keep regions small enough that targets.csv stays under ~50MB (git limit).',
    skills: [
      {
        id: 'addRegion',
        name: 'Add Region',
        description: 'Add a market segment. Regions can be geographic, vertical, or segment-based. IMPORTANT: Keep regions sized so targets stay under git file limits (~50MB).',
        phase: 'regions',
        parameters: [
          { name: 'name', type: 'string', required: true, description: 'Region name' },
          { name: 'definition', type: 'string', required: false, description: 'What defines this region' },
          { name: 'priority', type: 'number', required: false, description: '1 = highest priority' },
          { name: 'estimatedTargets', type: 'number', required: false, description: 'Estimated number of target companies' }
        ],
        returns: 'Region ID (string)',
        example: 'addRegion({ name: "Sydney Metro", definition: "Accounting firms in Greater Sydney", estimatedTargets: 500 })'
      },
      {
        id: 'getRegions',
        name: 'Get Regions',
        description: 'List all regions.',
        phase: 'any',
        parameters: [],
        returns: 'Array of region objects'
      }
    ]
  },
  {
    id: 'targets',
    name: 'Targets',
    description: 'Companies in a region that match your personas',
    skills: [
      {
        id: 'addTarget',
        name: 'Add Target',
        description: 'Add a target company to a region. Include persona fit reasoning and any signals.',
        phase: 'targets',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' },
          { name: 'name', type: 'string', required: true, description: 'Company name' },
          { name: 'domain', type: 'string', required: true, description: 'Company website' },
          { name: 'description', type: 'string', required: true, description: 'What the company does' },
          { name: 'personaFit', type: 'string', required: false, description: 'Why they match your personas' },
          { name: 'signals', type: 'string', required: false, description: 'Buying signals observed' }
        ],
        returns: 'Target ID (string)',
        example: 'addTarget("region_123", { name: "Smith & Co", domain: "smithco.com.au", description: "30-person accounting firm" })'
      },
      {
        id: 'getTargets',
        name: 'Get Targets',
        description: 'List all targets in a region.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' }
        ],
        returns: 'Array of target objects'
      }
    ]
  },
  {
    id: 'contacts',
    name: 'Contacts',
    description: 'People at target companies (2-5 per target)',
    skills: [
      {
        id: 'addContact',
        name: 'Add Contact',
        description: 'Add a contact at a target company. Each target has its own contacts file with 2-5 key people.',
        phase: 'contacts',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' },
          { name: 'targetId', type: 'string', required: true, description: 'Target company ID' },
          { name: 'name', type: 'string', required: true, description: 'Contact full name' },
          { name: 'role', type: 'string', required: true, description: 'Job title' },
          { name: 'linkedin', type: 'string', required: false, description: 'LinkedIn URL' },
          { name: 'email', type: 'string', required: false, description: 'Email address' },
          { name: 'notes', type: 'string', required: false, description: 'Personalization notes' },
          { name: 'researchNotes', type: 'string', required: false, description: 'In-depth research about this person' }
        ],
        returns: 'Contact ID (string)',
        example: 'addContact("region_123", "target_456", { name: "Sarah Chen", role: "Managing Partner", linkedin: "linkedin.com/in/sarah" })'
      },
      {
        id: 'getContacts',
        name: 'Get Contacts',
        description: 'Get contacts for a specific target.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' },
          { name: 'targetId', type: 'string', required: true, description: 'Target ID' }
        ],
        returns: 'Array of contact objects'
      },
      {
        id: 'getAllContactsInRegion',
        name: 'Get All Contacts in Region',
        description: 'Get all contacts across all targets in a region.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' }
        ],
        returns: 'Array of contact objects with target info'
      }
    ]
  },
  {
    id: 'partners',
    name: 'Partners',
    description: 'Channel partners, integration partners, and referral partners. Partners are stored per-region, just like businesses and contacts.',
    skills: [
      {
        id: 'addPartner',
        name: 'Add Partner',
        description: 'Add a partner to a region.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' },
          { name: 'name', type: 'string', required: true, description: 'Partner name' },
          { name: 'type', type: 'string', required: true, description: 'Partner type (e.g., "Accounting Software", "Payment Processing", "Franchise Network")' },
          { name: 'description', type: 'string', required: true, description: 'What the partner does / how they relate' },
          { name: 'personaFit', type: 'string', required: false, description: 'Partner persona/profile fit (e.g., "Agency Owner", "Head of Partnerships")' },
          { name: 'website', type: 'string', required: false, description: 'Partner website' },
          { name: 'contactName', type: 'string', required: false, description: 'Primary contact name' },
          { name: 'contactEmail', type: 'string', required: false, description: 'Primary contact email' },
          { name: 'contactPhone', type: 'string', required: false, description: 'Primary contact phone' },
          { name: 'notes', type: 'string', required: false, description: 'Notes about the partnership' }
        ],
        returns: 'Partner ID (string)',
        example: 'addPartner("region_123", { name: "Xero", type: "Accounting Software", description: "Cloud accounting platform" })'
      },
      {
        id: 'getPartners',
        name: 'Get Partners',
        description: 'List all partners in a region.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' }
        ],
        returns: 'Array of partner objects'
      },
      {
        id: 'getPartner',
        name: 'Get Partner',
        description: 'Get a single partner by ID.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' },
          { name: 'partnerId', type: 'string', required: true, description: 'Partner ID' }
        ],
        returns: 'Partner object or null'
      },
      {
        id: 'updatePartner',
        name: 'Update Partner',
        description: 'Update a partner\'s details or status.',
        phase: 'any',
        parameters: [
          { name: 'regionId', type: 'string', required: true, description: 'Region ID' },
          { name: 'partnerId', type: 'string', required: true, description: 'Partner ID' },
          { name: 'updates', type: 'object', required: true, description: 'Fields to update' }
        ],
        returns: 'boolean (success)'
      },
      {
        id: 'addPartnerContactStatus',
        name: 'Add Partner Contact Status',
        description: 'Add a workflow status for partner-linked contacts (separate from business contact statuses).',
        phase: 'any',
        parameters: [
          { name: 'name', type: 'string', required: true, description: 'Status name (e.g., "Partner Contacted")' },
          { name: 'description', type: 'string', required: false, description: 'What this stage means' },
          { name: 'color', type: 'string', required: true, description: 'Color hex code' },
          { name: 'order', type: 'number', required: false, description: 'Display order in funnel' }
        ],
        returns: 'Partner contact status ID (string)'
      },
      {
        id: 'getPartnerContactStatuses',
        name: 'Get Partner Contact Statuses',
        description: 'List all partner-contact statuses.',
        phase: 'any',
        parameters: [],
        returns: 'Array of partner-contact status objects'
      }
    ]
  },
  {
    id: 'portal',
    name: 'Portal',
    description: 'Web portal for visualization',
    skills: [
      {
        id: 'startPortal',
        name: 'Start Portal',
        description: 'Launches the web portal at http://localhost:3000.',
        phase: 'any',
        parameters: [],
        returns: 'void (opens browser)'
      }
    ]
  }
];

/**
 * Get a formatted summary of all available skills.
 * This is what an agent can read to understand its capabilities.
 */
export function getSkillSummary(): string {
  const lines: string[] = ['# Available Skills\n'];
  
  for (const category of SKILL_REGISTRY) {
    lines.push(`## ${category.name}`);
    lines.push(`${category.description}\n`);
    
    for (const skill of category.skills) {
      lines.push(`### \`${skill.id}\``);
      lines.push(skill.description);
      
      if (skill.parameters.length > 0) {
        lines.push('\n**Parameters:**');
        for (const param of skill.parameters) {
          const req = param.required ? '(required)' : '(optional)';
          lines.push(`- \`${param.name}\` ${req}: ${param.description}`);
        }
      }
      
      lines.push(`\n**Returns:** ${skill.returns}`);
      
      if (skill.example) {
        lines.push(`\n**Example:** \`${skill.example}\``);
      }
      
      lines.push('');
    }
  }
  
  return lines.join('\n');
}

/**
 * Get skills relevant to the current phase.
 */
export function getSkillsForPhase(phase: string): SkillDefinition[] {
  const skills: SkillDefinition[] = [];
  
  for (const category of SKILL_REGISTRY) {
    for (const skill of category.skills) {
      if (skill.phase === phase || skill.phase === 'any') {
        skills.push(skill);
      }
    }
  }
  
  return skills;
}

/**
 * Get a specific skill by ID.
 */
export function getSkill(id: string): SkillDefinition | undefined {
  for (const category of SKILL_REGISTRY) {
    const skill = category.skills.find(s => s.id === id);
    if (skill) return skill;
  }
  return undefined;
}

/**
 * Get a quick reference of skill IDs and descriptions.
 */
export function getSkillQuickRef(): string {
  const lines: string[] = [];
  
  for (const category of SKILL_REGISTRY) {
    lines.push(`\n${category.name}:`);
    for (const skill of category.skills) {
      lines.push(`  ${skill.id} — ${skill.description.split('.')[0]}`);
    }
  }
  
  return lines.join('\n');
}

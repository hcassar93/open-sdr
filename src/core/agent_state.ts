import { CSVManager } from '../tools/csv_manager.js';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.resolve('data');

export interface OutboundState {
  phase: 'new' | 'product' | 'personas' | 'regions' | 'targets' | 'contacts' | 'outreach';
  hasProduct: boolean;
  productName?: string;
  personaCount: number;
  regionCount: number;
  targetCount: number;
  contactCount: number;
  partnerCount: number;
  regions: RegionSummary[];
}

export interface RegionSummary {
  id: string;
  name: string;
  targetCount: number;
  contactCount: number;
}

/**
 * AgentState - Tracks the current state of the outbound operation
 * 
 * Data Model:
 * - product.csv: What you're selling
 * - personas.csv: Who you're targeting
 * - regions.csv: Market segments
 * - regions/{region_id}/targets.csv: Companies in that region
 * - regions/{region_id}/targets/{target_id}/contacts.csv: People at that company
 */
export class AgentState {
  /**
   * Load the current state from the data files
   */
  static load(): OutboundState {
    const product = CSVManager.read(path.join(DATA_DIR, 'product.csv'))[0];
    const personas = CSVManager.read(path.join(DATA_DIR, 'personas.csv'));
    const regionsData = CSVManager.read(path.join(DATA_DIR, 'regions.csv'));
    let totalPartners = 0;
    
    // Count targets and contacts across all regions
    let totalTargets = 0;
    let totalContacts = 0;
    const regions: RegionSummary[] = [];

    for (const region of regionsData) {
      const regionDir = path.join(DATA_DIR, 'regions', region.id);
      const targetsFile = path.join(regionDir, 'targets.csv');
      
      let regionTargets = 0;
      let regionContacts = 0;
      let regionPartners = 0;
      
      if (fs.existsSync(targetsFile)) {
        const targets = CSVManager.read(targetsFile);
        regionTargets = targets.length;
        totalTargets += regionTargets;
        
        // Count contacts per target
        for (const target of targets) {
          const contactsFile = path.join(regionDir, 'targets', target.id, 'contacts.csv');
          if (fs.existsSync(contactsFile)) {
            const contacts = CSVManager.read(contactsFile);
            regionContacts += contacts.length;
            totalContacts += contacts.length;
          }
        }
      }
      
      const partnersFile = path.join(regionDir, 'partners.csv');
      if (fs.existsSync(partnersFile)) {
        const partners = CSVManager.read(partnersFile);
        regionPartners = partners.length;
        totalPartners += regionPartners;
      }

      regions.push({
        id: region.id,
        name: region.name,
        targetCount: regionTargets,
        contactCount: regionContacts
      });
    }

    // Determine phase based on what exists
    let phase: OutboundState['phase'] = 'new';
    if (product) phase = 'product';
    if (personas.length > 0) phase = 'personas';
    if (regionsData.length > 0) phase = 'regions';
    if (totalTargets > 0) phase = 'targets';
    if (totalContacts > 0) phase = 'contacts';

    return {
      phase,
      hasProduct: !!product,
      productName: product?.name,
      personaCount: personas.length,
      regionCount: regionsData.length,
      targetCount: totalTargets,
      contactCount: totalContacts,
      partnerCount: totalPartners,
      regions
    };
  }

  /**
   * Get a detailed summary for display
   */
  static getSummary(): string {
    const state = this.load();
    
    if (state.phase === 'new') {
      return 'No outbound operation configured. Start by defining your product.';
    }

    const lines = [
      `Product: ${state.productName || 'Not defined'}`,
      `Phase: ${state.phase}`,
      `Personas: ${state.personaCount}`,
      '',
      `Regions: ${state.regionCount}`,
      ...state.regions.map(r => `  - ${r.name}: ${r.targetCount} targets, ${r.contactCount} contacts`),
      '',
      `Total Targets: ${state.targetCount}`,
      `Total Contacts: ${state.contactCount}`,
      `Total Partners: ${state.partnerCount}`
    ];

    return lines.join('\n');
  }

  /**
   * Get the next suggested action based on current state
   */
  static getNextAction(): string {
    const state = this.load();

    switch (state.phase) {
      case 'new':
        return 'Start by defining your product/offer. What are you selling?';
      case 'product':
        return 'Product defined. Now add your target personas - who are you trying to reach?';
      case 'personas':
        return `You have ${state.personaCount} persona(s). Now break down your market into regions small enough to manage.`;
      case 'regions':
        return `You have ${state.regionCount} regions. Start adding target companies to your priority regions.`;
      case 'targets':
        return `You have ${state.targetCount} targets. Now research and add contacts - the actual people to reach out to.`;
      case 'contacts':
        return `You have ${state.contactCount} contacts ready. Time to start outreach!`;
      default:
        return 'How can I help with your outbound operation?';
    }
  }
}

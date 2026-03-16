import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { SDRSkillSet } from './skills/sdr_skills.js';
import { AgentState } from './core/agent_state.js';
import { getSkillSummary, getSkillQuickRef, getSkillsForPhase } from './core/skill_registry.js';

const program = new Command();

program
  .name('open-sdr')
  .description('Open SDR - Agentic Sales Development Representative')
  .version('1.0.0');

// ============================================================================
// START - The main agentic entry point
// ============================================================================
program.command('start')
  .description('Start the SDR Agent session')
  .action(async () => {
    console.clear();
    console.log(chalk.bold.magenta(`
╔═══════════════════════════════════════════════════════════════╗
║                      OPEN SDR AGENT                           ║
║           Your AI-Powered Sales Development Partner           ║
╚═══════════════════════════════════════════════════════════════╝
`));

    // Load and display agent instructions
    const agentMd = fs.readFileSync(path.resolve('AGENT.md'), 'utf-8');
    
    // Check current state
    const state = AgentState.load();
    
    console.log(chalk.cyan('Agent Instructions loaded from AGENT.md'));
    console.log(chalk.dim('─'.repeat(60)));
    
    if (state.phase === 'new') {
      console.log(chalk.yellow('\n📋 No outbound operation configured.\n'));
      console.log(chalk.white(`To start, talk to the agent about your business.
The agent will guide you through:

  ${chalk.green('1.')} Product Definition — What you're selling
  ${chalk.green('2.')} Persona Definition — Who you're targeting
  ${chalk.green('3.')} Regional Breakdown — Segmenting your market (sized for git)
  ${chalk.green('4.')} Target Identification — Finding specific companies  
  ${chalk.green('5.')} Contact Research — Identifying 2-5 people per company
`));
    } else {
      console.log(chalk.green(`\n✅ Product: ${chalk.bold(state.productName || 'Not defined')}`));
      console.log(chalk.white(`   Phase: ${chalk.cyan(state.phase)}`));
      console.log(chalk.white(`   Personas: ${state.personaCount}`));
      console.log(chalk.white(`   Regions: ${state.regionCount}`));
      console.log(chalk.white(`   Targets: ${state.targetCount}`));
      console.log(chalk.white(`   Contacts: ${state.contactCount}\n`));
    }

    console.log(chalk.dim('─'.repeat(60)));
    console.log(chalk.white(`
${chalk.bold('How to proceed:')}

  ${chalk.cyan('Option A:')} Use this with an AI assistant (recommended)
    • Open this folder in VS Code with Copilot
    • The AGENT.md file contains full instructions
    • Chat with the agent to drive your outbound

  ${chalk.cyan('Option B:')} Use CLI commands manually
    • ${chalk.dim('npm run dev -- status')}    View current state
    • ${chalk.dim('npm run dev -- portal')}    Open the web dashboard
    • ${chalk.dim('npm run dev -- reset')}     Clear all data and start fresh
`));

    // Ask what they want to do
    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { name: '🌐 Open the web portal to visualize data', value: 'portal' },
        { name: '📊 View current campaign status', value: 'status' },
        { name: '💬 See example agent conversation', value: 'example' },
        { name: '🗑️  Reset and start fresh', value: 'reset' },
        { name: '👋 Exit', value: 'exit' }
      ]
    }]);

    switch (action) {
      case 'portal':
        await startPortal();
        break;
      case 'status':
        showStatus();
        break;
      case 'example':
        showExampleConversation();
        break;
      case 'reset':
        await resetData();
        break;
      case 'exit':
        console.log(chalk.dim('\nGoodbye! Run `npm run dev -- start` to return.\n'));
        break;
    }
  });

// ============================================================================
// PORTAL - Start the web visualization
// ============================================================================
program.command('portal')
  .description('Start the web portal to visualize campaign data')
  .action(startPortal);

async function startPortal() {
  console.log(chalk.cyan('\n🌐 Starting web portal...\n'));
  
  const spinner = ora('Launching server on http://localhost:3000').start();
  
  const server = spawn('npx', ['serve', '.', '-l', '3000'], {
    stdio: 'pipe',
    detached: false
  });

  server.stdout?.on('data', (data) => {
    const output = data.toString();
    if (output.includes('Accepting connections')) {
      spinner.succeed('Portal running at http://localhost:3000');
      console.log(chalk.dim('\nPress Ctrl+C to stop the server.\n'));
    }
  });

  server.stderr?.on('data', (data) => {
    const output = data.toString();
    if (output.includes('EADDRINUSE')) {
      spinner.warn('Port 3000 already in use. Portal may already be running.');
    }
  });

  // Keep the process alive
  await new Promise(() => {});
}

// ============================================================================
// STATUS - Show current campaign state
// ============================================================================
program.command('status')
  .description('Display current campaign status and data summary')
  .action(showStatus);

function showStatus() {
  const state = AgentState.load();
  
  console.log(chalk.bold.cyan('\n📊 Outbound Status\n'));
  console.log(chalk.dim('─'.repeat(50)));
  
  if (state.phase === 'new') {
    console.log(chalk.yellow('No outbound operation configured. Run `npm run dev -- start` to begin.\n'));
    return;
  }

  console.log(`${chalk.white('Product:')}  ${chalk.bold(state.productName || 'Not defined')}`);
  console.log(`${chalk.white('Phase:')}    ${chalk.cyan(state.phase)}`);
  console.log(`${chalk.white('Personas:')} ${state.personaCount}`);
  console.log();
  
  console.log(chalk.bold('Regions:'));
  if (state.regions.length === 0) {
    console.log(chalk.dim('  No regions defined yet.'));
  } else {
    state.regions.forEach((r: any) => {
      console.log(`  • ${r.name} (${r.targetCount} targets, ${r.contactCount} contacts)`);
    });
  }
  
  console.log(chalk.dim('\n─'.repeat(50)));
  console.log(chalk.dim('View in browser: npm run dev -- portal\n'));
}

// ============================================================================
// SKILLS - Discover available capabilities
// ============================================================================
program.command('skills')
  .description('List available skills for agents to discover')
  .option('-f, --full', 'Show full documentation for all skills')
  .option('-p, --phase <phase>', 'Show skills for a specific phase')
  .action((options) => {
    console.log(chalk.bold.cyan('\n🔧 Available Skills\n'));
    
    if (options.full) {
      console.log(getSkillSummary());
    } else if (options.phase) {
      const skills = getSkillsForPhase(options.phase);
      console.log(chalk.white(`Skills for phase: ${chalk.cyan(options.phase)}\n`));
      for (const skill of skills) {
        console.log(`  ${chalk.green(skill.id)} — ${skill.description.split('.')[0]}`);
      }
      console.log();
    } else {
      console.log(getSkillQuickRef());
      console.log(chalk.dim('\nUse --full for complete documentation, or --phase <phase> to filter.\n'));
    }
  });

// ============================================================================
// RESET - Clear all data
// ============================================================================
program.command('reset')
  .description('Clear all campaign data and start fresh')
  .action(resetData);

async function resetData() {
  const { confirm } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirm',
    message: chalk.red('This will delete all data. Are you sure?'),
    default: false
  }]);

  if (!confirm) {
    console.log(chalk.dim('\nCancelled.\n'));
    return;
  }

  const spinner = ora('Clearing data...').start();
  
  const dataDir = path.resolve('data');
  const regionsDir = path.join(dataDir, 'regions');
  
  // Remove regions subdirectories
  if (fs.existsSync(regionsDir)) {
    fs.rmSync(regionsDir, { recursive: true });
    fs.mkdirSync(regionsDir);
  }
  
  // Clear main CSVs (write header only)
  fs.writeFileSync(path.join(dataDir, 'product.csv'), 'id,name,description,value_prop,differentiator,pricing_model,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'personas.csv'), 'id,title,description,pain_points,goals,objections,triggers,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'partner_personas.csv'), 'id,title,description,pain_points,goals,objections,triggers,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'regions.csv'), 'id,name,definition,priority,estimated_targets,status,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'partners.csv'), 'id,name,type,description,persona_fit,website,contact_name,contact_email,contact_phone,notes,status,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'business_statuses.csv'), 'id,name,description,color,order,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'contact_statuses.csv'), 'id,name,description,color,order,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'partner_statuses.csv'), 'id,name,description,color,order,created_at\n');
  fs.writeFileSync(path.join(dataDir, 'partner_contact_statuses.csv'), 'id,name,description,color,order,created_at\n');
  
  spinner.succeed('All data cleared.');
  console.log(chalk.green('\nReady to start fresh. Run `npm run dev -- start` to begin.\n'));
}

// ============================================================================
// EXAMPLE - Show example agent conversation
// ============================================================================
function showExampleConversation() {
  console.log(chalk.bold.cyan('\n💬 Example Agent Conversation\n'));
  console.log(chalk.dim('─'.repeat(60)));
  console.log(`
${chalk.magenta('Agent:')} Let's set up your outbound operation. First, what are you 
       selling? Give me the quick pitch.

${chalk.green('You:')}   We build custom software for accounting firms - client 
       portals, workflow tools, that kind of thing.

${chalk.magenta('Agent:')} Got it. And what's the core value prop? Why would an 
       accounting firm choose custom over off-the-shelf?

${chalk.green('You:')}   Integration with their existing systems and matching their 
       specific workflows. Off-the-shelf forces them into a box.

${chalk.magenta('Agent:')} Perfect. Let me save that product definition.
       ${chalk.cyan('[Calls setProduct]')}

       Now, who specifically at these firms makes the buying decision?

${chalk.green('You:')}   Usually the Managing Partner or sometimes an Operations Director.

${chalk.magenta('Agent:')} Let's create both as personas. Managing Partner is the 
       decision maker, Ops Director is the champion.

       Tell me more about the Managing Partner - what problems keep 
       them up at night?

${chalk.green('You:')}   They're worried about client retention, staff efficiency, 
       and looking modern to their clients.

${chalk.magenta('Agent:')} Great. ${chalk.cyan('[Calls addPersona for each]')}

       Now let's talk regions. You mentioned Australian accounting 
       firms. How many total do you think exist in your target size?

${chalk.green('You:')}   Probably 5,000-10,000 in the 10-50 employee range.

${chalk.magenta('Agent:')} That's manageable but borderline for a single region. Let's 
       break it down by state - how many would be in NSW vs VIC vs 
       the rest? This keeps our data files healthy for git.

${chalk.dim('─'.repeat(60))}

${chalk.yellow('This is how the agent helps you build a real outbound operation.')}
${chalk.yellow('Open this folder in VS Code and chat with Copilot to start.')}
`);
  console.log();
}

// ============================================================================
// Demo command
// ============================================================================
program.command('mock')
  .description('Demo mode - add sample data')
  .action(async () => {
    console.log(chalk.cyan('\n🎭 Running demo mode...\n'));
    
    const spinner = ora('Setting up product...').start();
    
    // Create product
    SDRSkillSet.setProduct({
      name: 'Custom Software for Accounting',
      description: 'Bespoke client portals and workflow tools for accounting firms',
      valueProp: 'Purpose-built software that integrates with your existing systems and matches your unique workflows',
      differentiator: 'Built specifically for accounting workflows, not generic business software',
      pricingModel: 'Project-based with optional ongoing support'
    });
    
    await sleep(500);
    spinner.text = 'Adding personas...';
    
    // Add personas
    SDRSkillSet.addPersona({
      title: 'Managing Partner',
      description: 'Runs a 10-50 person accounting firm, responsible for firm strategy and major decisions',
      painPoints: 'Client retention, staff efficiency, looking modern to clients',
      goals: 'Grow the firm, improve profitability, reduce operational friction',
      objections: 'Cost, implementation time, staff learning curve',
      triggers: 'Lost client due to poor experience, staff complaints about systems, competitor modernizing'
    });
    
    SDRSkillSet.addPersona({
      title: 'Operations Director',
      description: 'Handles day-to-day operations, tech decisions, and staff management',
      painPoints: 'Disconnected systems, manual processes, staff frustration',
      goals: 'Streamline operations, improve staff satisfaction, reduce errors',
      objections: 'Integration complexity, staff training time',
      triggers: 'Major system failure, new staff onboarding pain, audit findings'
    });
    
    await sleep(500);
    spinner.text = 'Creating regions...';
    
    // Add regions
    const r1 = SDRSkillSet.addRegion({
      name: 'Sydney Metro',
      definition: 'Accounting firms in Greater Sydney area',
      priority: 1,
      estimatedBusinesses: 800
    });
    
    SDRSkillSet.addRegion({
      name: 'Melbourne Metro',
      definition: 'Accounting firms in Greater Melbourne area',
      priority: 2,
      estimatedBusinesses: 600
    });
    
    await sleep(500);
    spinner.text = 'Adding sample businesses...';
    
    // Add businesses
    const b1 = SDRSkillSet.addBusiness(r1, {
      name: 'Smith & Associates',
      domain: 'smithassociates.com.au',
      description: 'Boutique accounting firm, 35 staff, specializes in small business',
      personaFit: 'Perfect size, Managing Partner active on LinkedIn',
      signals: 'Posted about needing better client communication tools'
    });
    
    const b2 = SDRSkillSet.addBusiness(r1, {
      name: 'Pacific Accounting Group',
      domain: 'pacificaccounting.com.au',
      description: 'Multi-office firm, 45 employees across Sydney CBD and Parramatta',
      personaFit: 'Growing firm, multiple locations suggests workflow complexity',
      signals: 'Job listing mentions outdated practice management software'
    });
    
    await sleep(500);
    spinner.text = 'Researching contacts...';
    
    // Add contacts for business 1
    SDRSkillSet.addContact(r1, {
      businessId: b1,
      name: 'Sarah Chen',
      role: 'Managing Partner',
      linkedin: 'linkedin.com/in/sarahchen-cpa',
      notes: 'Decision maker',
      researchNotes: 'Active on LinkedIn, posts about practice efficiency. Recently shared article about client experience. 15 years at firm, became partner 2019.'
    });
    
    SDRSkillSet.addContact(r1, {
      businessId: b1,
      name: 'Mike Thompson',
      role: 'Operations Manager',
      linkedin: 'linkedin.com/in/mikethompson-ops',
      notes: 'Champion - handles tech decisions',
      researchNotes: 'Background in IT before accounting ops. Likely frustrated with current systems. Connected to 3 of our existing clients.'
    });
    
    // Add contacts for business 2
    SDRSkillSet.addContact(r1, {
      businessId: b2,
      name: 'Jennifer Walsh',
      role: 'CEO',
      linkedin: 'linkedin.com/in/jenniferwalsh',
      notes: 'Final decision maker',
      researchNotes: 'Growth-focused, expanded to second office in 2024. Previously at Big 4, may have higher expectations for systems.'
    });
    
    SDRSkillSet.addContact(r1, {
      businessId: b2,
      name: 'David Park',
      role: 'Head of Operations',
      linkedin: 'linkedin.com/in/davidpark-ops',
      notes: 'Champion',
      researchNotes: 'Manages both offices, likely feeling the pain of disconnected systems. Posted about remote work challenges.'
    });
    
    spinner.succeed('Demo data created!');
    
    console.log(chalk.green(`
✅ Created:
   • Product: "Custom Software for Accounting"
   • 2 Personas: Managing Partner, Operations Director
   • 2 Regions: Sydney Metro, Melbourne Metro
   • 2 Businesses
   • 4 Contacts (with research notes)

Run ${chalk.cyan('npm run dev -- portal')} to see it in the browser.
Run ${chalk.cyan('npm run dev -- status')} to see a summary.
`));
  });

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

program.parse(process.argv);

const path = require('path');
const readline = require('readline');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const Customer = require('../models/Customer');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const askQuestion = (rl, promptText) =>
  new Promise((resolve) => {
    rl.question(promptText, (answer) => resolve(answer));
  });

const askHiddenPassword = (promptText) =>
  new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question(promptText, (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    process.stdout.write(promptText);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let password = '';

    const onData = (char) => {
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(password);
      } else if (char === '\u0003') {
        stdin.setRawMode(Boolean(wasRaw));
        process.stdout.write('\n');
        process.exit(1);
      } else if (char === '\u007f' || char === '\b') {
        if (password.length > 0) {
          password = password.slice(0, -1);
          process.stdout.write('\b \b');
        }
      } else {
        password += char;
        process.stdout.write('*');
      }
    };

    stdin.on('data', onData);
  });

const createAgent = async () => {
  await connectDB();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const nameInput = await askQuestion(rl, 'Agent Name: ');
    const emailInput = await askQuestion(rl, 'Agent Email (@agent.gmail.com): ');
    rl.close();

    const passwordInput = await askHiddenPassword('Agent Password: ');

    const name = nameInput.trim();
    const email = emailInput.trim().toLowerCase();

    if (!name || !email || !passwordInput) {
      console.error('Error: Name, email, and password are all required.');
      process.exitCode = 1;
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      console.error('Error: Please enter a valid email address.');
      process.exitCode = 1;
      return;
    }

    if (!email.endsWith('@agent.gmail.com')) {
      console.error(
        'Error: Agent email must end with @agent.gmail.com.'
      );
      process.exitCode = 1;
      return;
    }

    const existing = await Customer.findOne({ email });
    if (existing) {
      console.error(`Error: An account with email ${email} already exists.`);
      process.exitCode = 1;
      return;
    }

    const hashedPassword = await bcrypt.hash(passwordInput, 10);

    const agent = await Customer.create({
      name,
      email,
      password: hashedPassword,
      role: 'agent',
    });

    console.log('Agent created successfully:', {
      _id: agent._id.toString(),
      name: agent.name,
      email: agent.email,
      role: agent.role,
    });
  } catch (error) {
    console.error('Failed to create agent:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

createAgent();

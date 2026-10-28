import argon2 from "argon2";
import z from 'zod';
import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { BadRequestError, ConflictError } from "../lib/errors.ts";
import { isValidPassword } from '../lib/validators.ts';

export async function register(req: Request, res: Response) {

 
  const registerUserBodySchema = z.object({
    firstname: z.string().trim().min(1).max(100),
    lastname: z.string().trim().min(1).max(100),
    email: z.email(),
    password: z.string(),
    confirm: z.string(),
  });

  const { firstname, lastname, email, password, confirm } = await registerUserBodySchema.parseAsync(req.body);

    // compare password / confirm
  if (password != confirm) {
    throw new BadRequestError("Password and confirmation do not match");
  }

  // password valide ?
  if (!isValidPassword(password)) {
    throw new BadRequestError("Password invalid");
  }

  // vérifier dans la BDD si l'email n'existe pas déjà ?
  const searchedUser = await prisma.user.findFirst({ where: { email } });
  if (searchedUser) {
    throw new ConflictError("User already exists");
  }

  // hash du mot passe
  const hashedPassword = await argon2.hash(password);

  // registre le nouvel utilisateur dans la BDD
  // newUser contient le nouvel utilisateur créé
  const newUser = await prisma.user.create({
    data: {
      firstname,
      lastname,
      email,
      password: hashedPassword
    },
    omit: {
      password: true, // Le champ 'password' ne sera pas renvoyé dans la variable 'newUser'
    },
  });

  // renvois le code 201 avec le nouvel utilisateur créé
  res.status(201).json(newUser);

}



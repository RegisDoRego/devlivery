import argon2 from "argon2";
import z from "zod";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../models/index.ts";
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from "../lib/errors.ts";
import { isValidPassword } from "../lib/validators.ts";

export async function register(req: Request, res: Response) {
  const registerUserBodySchema = z.object({
    firstname: z.string().trim().min(1).max(100),
    lastname: z.string().trim().min(1).max(100),
    email: z.email(),
    password: z.string(),
    confirm: z.string(),
  });

  const { firstname, lastname, email, password, confirm } =
    await registerUserBodySchema.parseAsync(req.body);

  // compare password / confirm
  if (password != confirm) {
    throw new BadRequestError("Password and confirmation does not match");
  }

  // password valide ?
  if (!isValidPassword(password)) {
    throw new BadRequestError("Invalid password");
  }

  // vérifier dans la BDD si l'email n'existe pas déjà ?
  const searchedUser = await prisma.user.findFirst({ where: { email } });
  if (searchedUser) {
    throw new ConflictError("This email address is already in use");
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
      password: hashedPassword,
    },
    omit: {
      password: true, // Le champ 'password' ne sera pas renvoyé dans la variable 'newUser'
    },
  });

  // renvois le code 201 avec le nouvel utilisateur créé
  res.status(201).json(newUser);
}

// --------------------------------
// POST /auth/login
// --------------------------------
export async function login(req: Request, res: Response) {
  // schema attendu du body
  const loginUserBodySchema = z.object({
    email: z.email(),
    password: z.string(),
  });

  // validation du body par Zod
  const { email, password } = await loginUserBodySchema.parseAsync(req.body);

  // rechercher l'utilisateur dans la BDD selon son email en vérifiant si il a un profil développeur pour le récupérer également
  const searchedUser = await prisma.user.findFirst({
    where: { email },
    include: { developerProfile: true },
  });
  // searchedUser.password --> mot de passe hashé et stocké dans la BDD
  // password --> mot de passe en clair reçu du body
  // Même message dans les deux cas : on ne révèle pas si l'email existe
  if (
    !searchedUser ||
    !(await argon2.verify(searchedUser.password, password))
  ) {
    throw new UnauthorizedError("Invalid credentials");
  }

  req.session.userId = searchedUser.id;

  //On détermine le type de compte, est-ce que le profil développeur est présent ? oui = dev sinon client
  const accountType = searchedUser.developerProfile ? "developer" : "client";

  //Le front pourra récupérer le type de compte
  res.status(200).json({
    message: "success",
    role: accountType,
  });
}

// --------------------------------
// POST /auth/logout
// --------------------------------
export function logout(req: Request, res: Response, next: NextFunction) {
  // Supprime la session côté serveur
  req.session.destroy((err) => {
    if (err) return next(err);

    res.clearCookie("connect.sid");
    res.status(204).send();
  });
}

// --------------------------------
// GET /auth/me
// --------------------------------
async function getAuthenticatedUser(req: Request) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("Utilisateur non authentifié");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      // Charge le profile developer si il existe et sa disponibilité (null si l'utilisateur est un client)
      developerProfile: {
        select: {
          id: true,
          availability: true,
        },
      },
    },
  });

  if (!user) {
    throw new UnauthorizedError("Utilisateur non trouvé");
  }

  return user;
}

export async function me(req: Request, res: Response) {
  const user = await getAuthenticatedUser(req);
  const accountType = user.developerProfile ? "developer" : "client";

  res.status(200).json({
    firstname: user.firstname,
    lastname: user.lastname,
    email: user.email,
    hasDeveloperProfile: user.developerProfile !== null,
    role: accountType,
    availability: user.developerProfile?.availability,
  });
}

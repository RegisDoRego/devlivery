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
    // Inscription client ou développeur
    accountType: z.enum(["client", "developer"]),
    priceHour: z.int().positive().optional(),
    specialities: z
      .array(z.enum(["front", "back", "fullstack", "mobile", "devops", "data"]))
      .optional(),
    stacks: z.array(z.number().int().positive()).optional(),
    acceptedTerms: z.literal(true, {
      error: "You must accept the legal notice and privacy policy",
    }),
  });

  const {
    firstname,
    lastname,
    email,
    password,
    confirm,
    accountType,
    priceHour,
    specialities,
    stacks,
  } = await registerUserBodySchema.parseAsync(req.body);

  // compare password / confirm
  if (password != confirm) {
    throw new BadRequestError("Password and confirmation does not match");
  }

  // password valide ?
  if (!isValidPassword(password)) {
    throw new BadRequestError("Invalid password");
  }
  if (accountType === "developer") {
    if (priceHour === undefined || !specialities?.length || !stacks?.length) {
      throw new BadRequestError("Missing developer information");
    }

    if (specialities.length > 2) {
      throw new BadRequestError("Maximum 2 specialities allowed");
    }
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

      ...(accountType === "developer" && {
        developerProfile: {
          create: {
            priceHour: priceHour!,
            specialities: {
              create: specialities!.map((speciality) => ({
                speciality,
              })),
            },
            stacks: {
              create: stacks!.map((stackId) => ({
                stack: {
                  connect: { id: stackId },
                },
              })),
            },
          },
        },
      }),
    },
    omit: {
      password: true,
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
          priceHour: true,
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
    id: user.id, // lets the chat tell my messages from the other person's
    firstname: user.firstname,
    lastname: user.lastname,
    email: user.email,
    hasDeveloperProfile: user.developerProfile !== null,
    role: accountType,
    availability: user.developerProfile?.availability,
    priceHour: user.developerProfile?.priceHour,
  });
}

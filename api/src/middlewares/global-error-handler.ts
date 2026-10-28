import type { NextFunction, Request, Response } from "express";
import z from "zod";


// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function globalErrorHandler(error: Error, req: Request, res: Response, next: NextFunction) { // 4 arguments, c'est spécifique à Express et c'est obligatoire

    // 1) Erreurs de validation Zod
    if (error instanceof z.ZodError) {
        console.info('ZodError', error);

        return res.status(400).json({
            error: z.prettifyError(error),
            status: 400, // Bad request
            stacktrace: error.stack ?? ""
        });
    }

    // Si l'erreur arrive à ce stade, il faut la logger avec un niveau approprié
    console.error('Internal server error', error);

    // 4) Gérer toutes les erreurs suivantes : code 500
    // Toutes les erreurs non traitées au dessus
    // - ex : la BDD plante
    // - ex : on a fait une erreur de syntaxe
    res.status(500).json({
        error: 'Internal server error',
        status: 500,
        stacktrace: error.stack ?? ""
    });



}
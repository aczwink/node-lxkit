/**
 * node-lxkit
 * Copyright (C) 2026 Amir Czwink (amir130@hotmail.de)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 * 
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * */
import path from "path";
import { Injectable } from "@aczwink/acts-util-node";
import { DistroPackageManager } from "../DistroPackageManager";
import { MachineContext } from "../../model/MachineContext";
import { CommandExecutor } from "../../services/CommandExecutor";
import { MachineConnection } from "../../model/MachineConnection";
import { FileSystemManager } from "../../services/FileSystemManager";
import { PacmanPackageManager } from "./PacmanPackageManager";

@Injectable
export class AURPackageManager implements DistroPackageManager
{
    constructor(private commandExecutor: CommandExecutor, private fileSystemManager: FileSystemManager, private pacmanPackageManager: PacmanPackageManager)
    {
    }

    //Public methods
    public async EnsureYayIsInstalled(connection: MachineConnection)
    {
        const result = await this.commandExecutor.ExecuteCommand0Or1(connection, "command", "-v", "yay");
        if(result)
            return;

        await this.pacmanPackageManager.InstallPackages(connection, ["base-devel", "git"]);

        const tmpDir = await this.fileSystemManager.CreateTempDirectory(connection);
        try
        {
            await this.commandExecutor.ExecuteCommandAt(connection, tmpDir, "git", "clone", "https://aur.archlinux.org/yay-bin.git");
            const yayDir = path.join(tmpDir, "yay-bin");
            await this.commandExecutor.ExecuteCommandAt(connection, yayDir, "makepkg", "-s");

            const fileNames = await this.fileSystemManager.ListDirectoryContents(connection, yayDir);
            const packageFileNames = fileNames.filter(x => x.endsWith(".pkg.tar.zst") && !x.includes("-debug-"));
            if(packageFileNames.length !== 1)
                throw new Error("Could not find correct package to install. Found: " + packageFileNames.join(",") + " Possible: " + fileNames.join(","));

            const packagePath = path.join(yayDir, packageFileNames[0]!);
            await this.commandExecutor.ExecuteCommand(connection, "sudo", "pacman", "--noconfirm", "-U", packagePath);
        }
        finally
        {
            await this.fileSystemManager.RemoveDirectoryRecursively(connection, tmpDir);
        }
    }

    public async InstallPackages(ctx: MachineContext, packageNames: string[]): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "yay", "--noconfirm", "-S", ...packageNames);
    }

    public async IsPackageInstalled(ctx: MachineContext, packageName: string): Promise<boolean>
    {
        return await this.commandExecutor.ExecuteCommand0Or1(ctx, "yay", "-Qq", packageName);
    }

    public async UninstallPackages(ctx: MachineContext, packageNames: string[]): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "yay", "--noconfirm", "-Rns", ...packageNames);
    }

    public async UpgradeAllInstalledPackages(ctx: MachineContext): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "yay", "--noconfirm", "-Sua");
    }
}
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
import { UsersManager } from "../../services/UsersManager";
import { RootFileSystemManager } from "../../services/RootFileSystemManager";

@Injectable
export class AURPackageManager implements DistroPackageManager
{
    constructor(private commandExecutor: CommandExecutor, private fileSystemManager: FileSystemManager, private pacmanPackageManager: PacmanPackageManager, private usersManager: UsersManager, private rootFileSystemManager: RootFileSystemManager)
    {
    }

    //Public methods
    public async InstallPackages(ctx: MachineContext, packageNames: string[], userName?: string): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, ...this.GetUserNameCommandArgs(userName), "yay", "--noconfirm", "-S", ...packageNames);
    }

    public async InstallYay(connection: MachineConnection, userName?: string)
    {
        await this.pacmanPackageManager.InstallPackages(connection, ["base-devel", "git"]);

        const tmpDir = await this.fileSystemManager.CreateTempDirectory(connection);
        if(userName !== undefined)
        {
            const uid = await this.usersManager.QueryUserId(connection, userName);
            await this.rootFileSystemManager.ChangeOwnerAndGroup(connection, tmpDir, uid!, 0);
        }
        try
        {
            await this.commandExecutor.ExecuteCommandAt(connection, tmpDir, ...this.GetUserNameCommandArgs(userName), "git", "clone", "https://aur.archlinux.org/yay-bin.git");
            const yayDir = path.join(tmpDir, "yay-bin");
            await this.commandExecutor.ExecuteCommandAt(connection, yayDir, ...this.GetUserNameCommandArgs(userName), "makepkg", "-si", "--noconfirm");
        }
        finally
        {
            if(userName !== undefined)
                await this.rootFileSystemManager.RemoveDirectoryRecursively(connection, tmpDir);
            else
                await this.fileSystemManager.RemoveDirectoryRecursively(connection, tmpDir);
        }
    }

    public async IsPackageInstalled(ctx: MachineContext, packageName: string): Promise<boolean>
    {
        return await this.commandExecutor.ExecuteCommand0Or1(ctx, "yay", "-Qq", packageName);
    }

    public async IsYayInstalled(connection: MachineConnection)
    {
        return await this.commandExecutor.ExecuteCommand0Or1(connection, "command", "-v", "yay");
    }

    public async UninstallPackages(ctx: MachineContext, packageNames: string[]): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "yay", "--noconfirm", "-Rns", ...packageNames);
    }

    public async UpgradeAllInstalledPackages(ctx: MachineContext): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "yay", "--noconfirm", "-Sua");
    }

    //Private methods
    private GetUserNameCommandArgs(userName?: string)
    {
        const args = [];
        if(userName !== undefined)
            args.push("sudo", "-u", userName);
        return args;
    }
}